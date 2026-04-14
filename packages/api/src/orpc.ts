import { os } from '@orpc/server'
import { ORPCError } from '@orpc/server'
import { db } from '@traefik-manage/db'
import { auth } from '@traefik-manage/auth/server'
import type { Permission } from '@traefik-manage/auth/permissions'
import { z } from 'zod'

type OrpcContext = {
    db: typeof db,
    user: typeof auth.$Infer.Session.user | null,
    session: typeof auth.$Infer.Session.session | null,
    headers: Headers
}

// Step 1: Define base context with headers
export const base = os.$context<{ headers: OrpcContext["headers"] }>()

// Step 2: Add db and optional auth
const withDbAndOptionalAuth = base.middleware(async ({ context, next }) => {
    const sessionData = await auth.api.getSession({
        headers: context.headers,
    })

    return next({
        context: {
            db,
            session: sessionData?.session ?? null,
            user: sessionData?.user ?? null,
        },
    })
})

// Step 3: Protected middleware (requires auth)
const withDbAndAuth = base.middleware(async ({ context, next }) => {
    const sessionData = await auth.api.getSession({
        headers: context.headers,
    })

    if (!sessionData?.session || !sessionData?.user) {
        throw new ORPCError('UNAUTHORIZED', {
            message: 'Authentication required',
        })
    }

    return next({
        context: {
            db,
            session: sessionData.session,
            user: sessionData.user,
        },
    })
})

// Public procedures (no auth required, but user is available if logged in)
export const publicProcedure = base.use(withDbAndOptionalAuth)

// Protected procedures (auth required)
export const protectedProcedure = base.use(withDbAndAuth)

// Step 4: Organization middleware (requires auth + org membership)
export const orgMiddleware = os.middleware(async ({ context, next }, input: { organizationId: string }) => {
    // We can safe cast or infer context. ideally we export the Context type from step 3
    const ctx = context as OrpcContext

    const user = ctx.user
    if (!user) {
        throw new ORPCError('UNAUTHORIZED', {
            message: 'Authentication required',
        })
    }


    // TODO: should we use drizzle or betterauth here?
    // const memberRecord = await ctx.db.query.member.findFirst({
    //     where: (fields, ops) => ops.and(
    //         ops.eq(fields.organizationId, input.organizationId),
    //         ops.eq(fields.userId, ctx.user!.id)
    //     )
    // })

    // Membership check (BetterAuth = source of truth) becuase the schema come from them.
    const { members } = await auth.api.listMembers({
        headers: ctx.headers,
        query: {
            organizationId: input.organizationId,
            filterField: 'userId',
            filterOperator: 'eq',
            filterValue: user.id,
            limit: 1,
        }
    })

    const memberRecord = members[0]

    if (!memberRecord) {
        throw new ORPCError('FORBIDDEN', {
            message: 'You are not a member of this organization',
        })
    }

    return next({
        context: {
            ...context, // Spread ORIGINAL context to preserve full types
            orgHelper: {
                member: memberRecord,
                ensurePermission: async (permission: Permission) => {
                    const { success } = await auth.api.hasPermission({
                        headers: ctx.headers,
                        body: {
                            permission,
                            organizationId: input.organizationId
                        }
                    })

                    if (!success) {
                        throw new ORPCError('FORBIDDEN', {
                            message: 'You do not have permission to perform this action',
                        })
                    }
                }
            }
        },
    })
})

export const orgProcedure = protectedProcedure
    .input(z.object({ organizationId: z.string() }))
    .use(orgMiddleware)
