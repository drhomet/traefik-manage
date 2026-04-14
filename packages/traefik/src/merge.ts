import type { UnifiedConfig, Router, Service, Middleware } from './types'

export function mergeConfigs(sources: {
  routers: Router[]
  services: Service[]
  middlewares: Middleware[]
}[]): UnifiedConfig {
  const routers: Router[] = []
  const services: Service[] = []
  const middlewares: Middleware[] = []

  for (const source of sources) {
    routers.push(...source.routers)
    services.push(...source.services)
    middlewares.push(...source.middlewares)
  }

  return { routers, services, middlewares }
}
