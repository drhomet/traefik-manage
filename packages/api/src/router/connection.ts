import { z } from 'zod'
import { protectedProcedure, orgProcedure, orgMiddleware } from '../orpc'
import { connectionSettings, daemonHost, eq } from '@traefik-manage/db'

const getSettings = orgProcedure
  .handler(async ({ context, input }) => {
    const settings = await context.db.query.connectionSettings.findFirst({
      where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
    })

    return {
      traefikApiUrl: settings?.traefikApiUrl ?? '',
      configDirPath: settings?.configDirPath ?? '',
    }
  })

const updateSettings = protectedProcedure
  .input(z.object({
    organizationId: z.string(),
    traefikApiUrl: z.string().optional(),
    configDirPath: z.string().optional(),
  }))
  .use(orgMiddleware)
  .handler(async ({ context, input }) => {
    await context.orgHelper.ensurePermission({ config: ['read'] })

    const existing = await context.db.query.connectionSettings.findFirst({
      where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
    })

    if (existing) {
      await context.db
        .update(connectionSettings)
        .set({
          traefikApiUrl: input.traefikApiUrl,
          configDirPath: input.configDirPath,
        })
        .where(eq(connectionSettings.organizationId, input.organizationId))
    } else {
      await context.db.insert(connectionSettings).values({
        organizationId: input.organizationId,
        traefikApiUrl: input.traefikApiUrl,
        configDirPath: input.configDirPath,
      })
    }

    return { success: true }
  })

const testConnection = orgProcedure
  .handler(async ({ context, input }) => {
    const settings = await context.db.query.connectionSettings.findFirst({
      where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
    })

    if (!settings?.traefikApiUrl) {
      return { success: false as const, error: 'No Traefik API URL configured' }
    }

    try {
      const res = await fetch(`${settings.traefikApiUrl}/api/overview`)
      if (!res.ok) {
        return { success: false as const, error: `HTTP ${res.status}: ${res.statusText}` }
      }
      return { success: true as const }
    } catch (err) {
      return {
        success: false as const,
        error: err instanceof Error ? err.message : 'Connection failed',
      }
    }
  })

const listDaemons = orgProcedure
  .handler(async ({ context, input }) => {
    const daemons = await context.db.query.daemonHost.findMany({
      where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
    })

    const now = new Date()
    return daemons.map((d) => ({
      ...d,
      online: d.lastSeenAt ? (now.getTime() - d.lastSeenAt.getTime()) < 30_000 : false,
    }))
  })

const registerDaemon = protectedProcedure
  .input(z.object({
    organizationId: z.string(),
    name: z.string().min(1),
    hostUrl: z.string().min(1),
  }))
  .use(orgMiddleware)
  .handler(async ({ context, input }) => {
    await context.orgHelper.ensurePermission({ config: ['read'] })

    const [inserted] = await context.db.insert(daemonHost).values({
      organizationId: input.organizationId,
      name: input.name,
      hostUrl: input.hostUrl,
    }).returning()

    return { daemon: inserted }
  })

const deleteDaemon = protectedProcedure
  .input(z.object({
    organizationId: z.string(),
    daemonId: z.string(),
  }))
  .use(orgMiddleware)
  .handler(async ({ context, input }) => {
    await context.orgHelper.ensurePermission({ config: ['read'] })

    await context.db
      .delete(daemonHost)
      .where(eq(daemonHost.id, input.daemonId))

    return { success: true }
  })

export const connectionRouter = {
  getSettings,
  updateSettings,
  testConnection,
  listDaemons,
  registerDaemon,
  deleteDaemon,
}
