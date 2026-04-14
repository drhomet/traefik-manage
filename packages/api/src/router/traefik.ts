import { orgProcedure } from '../orpc'
import { fetchRouters, fetchServices, fetchMiddlewares } from '@traefik-manage/traefik'

export const traefikRouter = {
  routers: orgProcedure
    .handler(async ({ context, input }) => {
      const settings = await context.db.query.connectionSettings.findFirst({
        where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
      })

      if (!settings?.traefikApiUrl) {
        return { routers: [], error: 'No Traefik API URL configured' }
      }

      try {
        const routers = await fetchRouters(settings.traefikApiUrl)
        return { routers, error: null }
      } catch (err) {
        return {
          routers: [],
          error: err instanceof Error ? err.message : 'Failed to fetch routers',
        }
      }
    }),

  services: orgProcedure
    .handler(async ({ context, input }) => {
      const settings = await context.db.query.connectionSettings.findFirst({
        where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
      })

      if (!settings?.traefikApiUrl) {
        return { services: [], error: 'No Traefik API URL configured' }
      }

      try {
        const services = await fetchServices(settings.traefikApiUrl)
        return { services, error: null }
      } catch (err) {
        return {
          services: [],
          error: err instanceof Error ? err.message : 'Failed to fetch services',
        }
      }
    }),

  middlewares: orgProcedure
    .handler(async ({ context, input }) => {
      const settings = await context.db.query.connectionSettings.findFirst({
        where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
      })

      if (!settings?.traefikApiUrl) {
        return { middlewares: [], error: 'No Traefik API URL configured' }
      }

      try {
        const middlewares = await fetchMiddlewares(settings.traefikApiUrl)
        return { middlewares, error: null }
      } catch (err) {
        return {
          middlewares: [],
          error: err instanceof Error ? err.message : 'Failed to fetch middlewares',
        }
      }
    }),
}
