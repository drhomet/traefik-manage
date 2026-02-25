import { z } from 'zod'
import { and, asc, desc, eq } from 'drizzle-orm'
import { ORPCError } from '@orpc/server'
import { playbooks as playbookTable } from '@quiz-hustlers/db/schema'
import { protectedProcedure, orgMiddleware } from '../orpc'

const listByOrganization = protectedProcedure
  .input(
    z.object({
      organizationId: z.uuid(),
      includeArchived: z.boolean().optional().default(false),
    }),
  )
  .use(orgMiddleware)
  .handler(async ({ input, context }) => {
    await context.orgHelper.ensurePermission({ playbook: ['read'] })

    const where = input.includeArchived
      ? eq(playbookTable.organizationId, input.organizationId)
      : and(
          eq(playbookTable.organizationId, input.organizationId),
          eq(playbookTable.isArchived, false),
        )

    const playbooks = await context.db
      .select()
      .from(playbookTable)
      .where(where)
      .orderBy(asc(playbookTable.isArchived), desc(playbookTable.createdAt))

    return playbooks
  })

const canCreate = protectedProcedure
  .input(
    z.object({
      organizationId: z.uuid(),
    }),
  )
  .use(orgMiddleware)
  .handler(async ({ context }) => {
    const startedAt = Date.now()
    await context.orgHelper.ensurePermission({ playbook: ['create'] })
    return {
      allowed: true,
      timingMs: {
        total: Date.now() - startedAt,
      },
    }
  })

const create = protectedProcedure
  .input(
    z.object({
      organizationId: z.uuid(),
      title: z.string().trim().min(1),
      description: z.string().trim().optional(),
    }),
  )
  .use(orgMiddleware)
  .handler(async ({ input, context }) => {
    await context.orgHelper.ensurePermission({ playbook: ['create'] })

    const [playbook] = await context.db
      .insert(playbookTable)
      .values({
        organizationId: input.organizationId,
        title: input.title,
        description: input.description,
        createdBy: context.user.id,
        isArchived: false,
      })
      .returning()

    return playbook
  })

const archive = protectedProcedure
  .input(
    z.object({
      organizationId: z.uuid(),
      playbookId: z.uuid(),
    }),
  )
  .use(orgMiddleware)
  .handler(async ({ input, context }) => {
    await context.orgHelper.ensurePermission({ playbook: ['update'] })

    const playbook = await context.db.query.playbooks.findFirst({
      where: and(
        eq(playbookTable.id, input.playbookId),
        eq(playbookTable.organizationId, input.organizationId),
      ),
    })

    if (!playbook) {
      throw new ORPCError('NOT_FOUND', { message: 'Playbook not found' })
    }

    await context.db
      .update(playbookTable)
      .set({
        isArchived: true,
        updatedAt: new Date(),
      })
      .where(eq(playbookTable.id, input.playbookId))

    return { success: true }
  })

const remove = protectedProcedure
  .input(
    z.object({
      organizationId: z.uuid(),
      playbookId: z.uuid(),
    }),
  )
  .use(orgMiddleware)
  .handler(async ({ input, context }) => {
    await context.orgHelper.ensurePermission({ playbook: ['delete'] })

    const playbook = await context.db.query.playbooks.findFirst({
      where: and(
        eq(playbookTable.id, input.playbookId),
        eq(playbookTable.organizationId, input.organizationId),
      ),
    })

    if (!playbook) {
      throw new ORPCError('NOT_FOUND', { message: 'Playbook not found' })
    }

    await context.db.delete(playbookTable).where(eq(playbookTable.id, input.playbookId))
    return { success: true }
  })

export const playbooksRouter = {
  listByOrganization,
  canCreate,
  create,
  archive,
  remove,
}
