import { z } from 'zod'
import { protectedProcedure, orgMiddleware } from '../orpc'
import { member as memberTable, user as userTable, eq, asc, count, sql } from '@traefik-manage/db'
import { auth } from '@traefik-manage/auth/server'
import { ORPCError } from '@orpc/server'

// List members for a space with pagination
// Uses Drizzle with SQL CASE WHEN for DB-level role priority sorting (owner > admin > member).
// RBAC is enforced by orgMiddleware (BetterAuth) before the handler runs.
//
// Alternative (BetterAuth-only approach):
// Simpler but fetches all members on every request which doesn't scale for large orgs.
// const ROLE_PRIORITY = { owner: 0, admin: 1, member: 2 }
// const { members: allMembers, total } = await auth.api.listMembers({
//     headers: context.headers,
//     query: { organizationId: input.organizationId, limit: 1000 },
// })
// const sorted = [...allMembers].sort((a, b) => {
//     return (ROLE_PRIORITY[a.role] ?? 3) - (ROLE_PRIORITY[b.role] ?? 3)
// })
// const paged = sorted.slice((input.page - 1) * input.limit, input.page * input.limit)
const listBySpace = protectedProcedure
    .input(
        z.object({
            organizationId: z.uuid(),
            page: z.number().min(1).default(1),
            limit: z.number().min(1).max(100).default(10),
        })
    )
    .use(orgMiddleware)
    .handler(async ({ input, context }) => {
        const offset = (input.page - 1) * input.limit

        // Role priority: owner=0, admin=1, member=2
        const rolePriority = sql`CASE ${memberTable.role}
            WHEN 'owner' THEN 0
            WHEN 'admin' THEN 1
            WHEN 'member' THEN 2
            ELSE 3
        END`

        const [{ total }] = await context.db
            .select({ total: count() })
            .from(memberTable)
            .where(eq(memberTable.organizationId, input.organizationId))

        const members = await context.db
            .select({
                id: memberTable.id,
                organizationId: memberTable.organizationId,
                userId: memberTable.userId,
                role: memberTable.role,
                createdAt: memberTable.createdAt,
                user: {
                    id: userTable.id,
                    name: userTable.name,
                    email: userTable.email,
                    image: userTable.image,
                },
            })
            .from(memberTable)
            .innerJoin(userTable, eq(memberTable.userId, userTable.id))
            .where(eq(memberTable.organizationId, input.organizationId))
            .orderBy(asc(rolePriority), asc(memberTable.createdAt))
            .limit(input.limit)
            .offset(offset)

        return {
            members: members as (typeof members[number] & { role: 'owner' | 'admin' | 'member' })[],
            pagination: {
                page: input.page,
                limit: input.limit,
                totalCount: total,
                totalPages: Math.ceil(total / input.limit),
            },
        }
    })

// List members for the current user's active organization
const listByActiveOrg = protectedProcedure
    .input(
        z.object({
            page: z.number().min(1).default(1),
            limit: z.number().min(1).max(100).default(10),
        })
    )
    .handler(async ({ input, context }) => {
        const sessionData = await auth.api.getSession({
            headers: context.headers,
        })

        const organizationId = sessionData?.session?.activeOrganizationId

        if (!organizationId) {
            return {
                members: [],
                pagination: {
                    page: input.page,
                    limit: input.limit,
                    totalCount: 0,
                    totalPages: 0,
                },
            }
        }

        const offset = (input.page - 1) * input.limit

        const rolePriority = sql`CASE ${memberTable.role}
            WHEN 'owner' THEN 0
            WHEN 'admin' THEN 1
            WHEN 'member' THEN 2
            ELSE 3
        END`

        const [{ total }] = await context.db
            .select({ total: count() })
            .from(memberTable)
            .where(eq(memberTable.organizationId, organizationId))

        const members = await context.db
            .select({
                id: memberTable.id,
                organizationId: memberTable.organizationId,
                userId: memberTable.userId,
                role: memberTable.role,
                createdAt: memberTable.createdAt,
                user: {
                    id: userTable.id,
                    name: userTable.name,
                    email: userTable.email,
                    image: userTable.image,
                },
            })
            .from(memberTable)
            .innerJoin(userTable, eq(memberTable.userId, userTable.id))
            .where(eq(memberTable.organizationId, organizationId))
            .orderBy(asc(rolePriority), asc(memberTable.createdAt))
            .limit(input.limit)
            .offset(offset)

        return {
            members: members as (typeof members[number] & { role: 'owner' | 'admin' | 'member' })[],
            pagination: {
                page: input.page,
                limit: input.limit,
                totalCount: total,
                totalPages: Math.ceil(total / input.limit),
            },
        }
    })

// List all memberships for a user (Keeps protectedProcedure as it focuses on USER not ORG context)
const listByUser = protectedProcedure
    .input(
        z.object({
            userId: z.uuid(),
            page: z.number().min(1).default(1),
            limit: z.number().min(1).max(100).default(10),
        })
    )
    .handler(async ({ input, context }) => {
        const offset = (input.page - 1) * input.limit

        // Use BetterAuth to list memberships for a user
        const { members, total } = await auth.api.listMembers({
            headers: context.headers,
            query: {
                filterField: 'userId',
                filterOperator: 'eq',
                filterValue: input.userId,
                limit: input.limit,
                offset,
            }
        })

        return {
            memberships: members,
            pagination: {
                page: input.page,
                limit: input.limit,
                totalCount: total,
                totalPages: Math.ceil(total / input.limit),
            },
        }
    })

// Get single member by ID
// This remains protectedProcedure as it needs manual org check after query
const getById = protectedProcedure
    .input(z.object({ id: z.uuid() }))
    .handler(async ({ input, context }) => {
        // Use BetterAuth to get a single member by ID
        const { members } = await auth.api.listMembers({
            headers: context.headers,
            query: {
                filterField: 'id',
                filterOperator: 'eq',
                filterValue: input.id,
                limit: 1,
            }
        })

        const result = members[0]

        if (!result) {
            throw new Error('Member not found')
        }

        // Ensure viewer has access to this member's organization
        const viewerMember = await auth.api.listMembers({
            headers: context.headers,
            query: {
                organizationId: result.organizationId,
                filterField: 'userId',
                filterOperator: 'eq',
                filterValue: context.user.id,
                limit: 1,
            }
        })

        if (viewerMember.members.length === 0) {
            throw new ORPCError('FORBIDDEN', { message: 'You do not have access to this organization' })
        }

        return result
    })

// Add member to space
const create = protectedProcedure
    .input(
        z.object({
            userId: z.uuid(),
            organizationId: z.uuid(),
            role: z.enum(['owner', 'admin', 'member']),
        })
    )
    .use(orgMiddleware)
    .handler(async ({ input, context }) => {
        // RBAC Check: Only admins/owners can add members
        await context.orgHelper.ensurePermission({ member: ['create'] })

        // Use better-auth api to add member
        const result = await auth.api.addMember({
            body: {
                userId: input.userId,
                organizationId: input.organizationId,
                role: input.role,
            },
            headers: context.headers,
        })

        return result
    })

// Update member role
const updateRole = protectedProcedure
    .input(
        z.object({
            id: z.uuid(), // This is member ID
            organizationId: z.uuid(),
            role: z.enum(['owner', 'admin', 'member']),
        })
    )
    .use(orgMiddleware)
    .handler(async ({ input, context }) => {
        // RBAC Check: Only admins/owners can update roles
        await context.orgHelper.ensurePermission({ member: ['update'] })

        const result = await auth.api.updateMemberRole({
            body: {
                memberId: input.id,
                role: input.role,
                organizationId: input.organizationId,
            },
            headers: context.headers
        })

        return result
    })

// Remove member from space
const remove = protectedProcedure
    .input(
        z.object({
            id: z.uuid(),
            organizationId: z.uuid()
        })
    )
    .use(orgMiddleware)
    .handler(async ({ input, context }) => {
        // RBAC Check: Only admins/owners can remove members
        await context.orgHelper.ensurePermission({ member: ['delete'] })

        await auth.api.removeMember({
            body: {
                memberIdOrEmail: input.id,
                organizationId: input.organizationId,
            },
            headers: context.headers
        })

        return { success: true, id: input.id }
    })

// Invite member to space
const invite = protectedProcedure
    .input(
        z.object({
            email: z.string().email(),
            role: z.enum(['owner', 'admin', 'member']).default('member'),
            organizationId: z.uuid(),
        })
    )
    .use(orgMiddleware)
    .handler(async ({ input, context }) => {
        // RBAC Check: Only admins/owners can invite
        await context.orgHelper.ensurePermission({ member: ['create'] })

        const invitation = await auth.api.createInvitation({
            body: {
                email: input.email,
                role: input.role,
                organizationId: input.organizationId,
            },
            headers: context.headers,
        })

        return invitation
    })

const listMyInvitations = protectedProcedure
    .handler(async ({ context }) => {
        const invitations = await auth.api.listUserInvitations({
            headers: context.headers,
        })

        const pendingInvitations = invitations.filter(
            (invitation: any) => invitation.status === 'pending'
        )

        const enrichedInvitations = await Promise.all(
            pendingInvitations.map(async (invitation: any) => {
                const inviter = invitation.inviterId
                    ? await context.db
                        .select({
                            id: userTable.id,
                            name: userTable.name,
                            email: userTable.email,
                        })
                        .from(userTable)
                        .where(eq(userTable.id, invitation.inviterId))
                        .limit(1)
                        .then((rows) => rows[0] ?? null)
                    : null

                return {
                    ...invitation,
                    organization: {
                        id: invitation.organizationId,
                        name: invitation.organizationName ?? 'Organization',
                    },
                    inviter,
                }
            })
        )

        return {
            invitations: enrichedInvitations,
            count: enrichedInvitations.length,
        }
    })

const acceptInvitation = protectedProcedure
    .input(
        z.object({
            invitationId: z.string(),
        })
    )
    .handler(async ({ input, context }) => {
        const invitation = await auth.api.acceptInvitation({
            body: {
                invitationId: input.invitationId,
            },
            headers: context.headers,
        })

        return invitation
    })

const rejectInvitation = protectedProcedure
    .input(
        z.object({
            invitationId: z.string(),
        })
    )
    .handler(async ({ input, context }) => {
        const invitation = await auth.api.rejectInvitation({
            body: {
                invitationId: input.invitationId,
            },
            headers: context.headers,
        })

        return invitation
    })

const cancelInvitation = protectedProcedure
    .input(
        z.object({
            organizationId: z.uuid(),
            invitationId: z.string(),
        })
    )
    .use(orgMiddleware)
    .handler(async ({ input, context }) => {
        // RBAC Check: Only admins/owners can cancel invitations in their org
        await context.orgHelper.ensurePermission({ member: ['create'] })

        const invitation = await auth.api.cancelInvitation({
            body: {
                invitationId: input.invitationId,
            },
            headers: context.headers,
        })

        return invitation
    })

export const membersRouter = {
    listBySpace,
    listByActiveOrg,
    listByUser,
    getById,
    create,
    updateRole,
    remove,
    invite,
    listMyInvitations,
    acceptInvitation,
    rejectInvitation,
    cancelInvitation,
}
