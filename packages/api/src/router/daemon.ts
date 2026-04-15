import { z } from 'zod'
import { publicProcedure } from '../orpc'
import { daemonHost, daemonCachedState, eq } from '@traefik-manage/db'

const report = publicProcedure
  .input(z.object({
    apiKey: z.string(),
    containers: z.array(z.object({
      id: z.string(),
      name: z.string(),
      image: z.string(),
      state: z.string(),
      config: z.object({
        routers: z.array(z.any()),
        services: z.array(z.any()),
        middlewares: z.array(z.any()),
      }),
    })),
  }))
  .handler(async ({ context, input }) => {
    // Find daemon host by API key
    const host = await context.db.query.daemonHost.findFirst({
      where: (fields, ops) => ops.eq(fields.apiKey, input.apiKey),
    })

    if (!host) {
      return { success: false as const, error: 'Invalid API key' }
    }

    const now = new Date()

    // Update last seen
    await context.db
      .update(daemonHost)
      .set({ lastSeenAt: now })
      .where(eq(daemonHost.id, host.id))

    // Upsert cached state
    const existing = await context.db.query.daemonCachedState.findFirst({
      where: (fields, ops) => ops.eq(fields.daemonHostId, host.id),
    })

    if (existing) {
      await context.db
        .update(daemonCachedState)
        .set({
          containersJson: JSON.stringify(input.containers),
          lastReportedAt: now,
        })
        .where(eq(daemonCachedState.daemonHostId, host.id))
    } else {
      await context.db.insert(daemonCachedState).values({
        daemonHostId: host.id,
        containersJson: JSON.stringify(input.containers),
        lastReportedAt: now,
      })
    }

    return { success: true as const }
  })

export const daemonRouter = {
  report,
}
