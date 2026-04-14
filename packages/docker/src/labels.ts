import type { TraefikConfig, TraefikRouter, TraefikService, TraefikMiddleware } from './types'

export function parseTraefikLabels(labels: Record<string, string>): TraefikConfig {
  const routers: TraefikRouter[] = []
  const services: TraefikService[] = []
  const middlewares: TraefikMiddleware[] = []

  const routerNames = new Set<string>()
  const serviceNames = new Set<string>()
  const middlewareMap = new Map<string, { type: string; config: Record<string, unknown> }>()

  for (const [key, value] of Object.entries(labels)) {
    const routerMatch = key.match(/^traefik\.http\.routers\.([^.]+)\./)
    if (routerMatch) routerNames.add(routerMatch[1])

    const serviceMatch = key.match(/^traefik\.http\.services\.([^.]+)\./)
    if (serviceMatch) serviceNames.add(serviceMatch[1])

    // traefik.http.middlewares.<name>.<type>.<...rest>
    const mwMatch = key.match(/^traefik\.http\.middlewares\.([^.]+)\.([^.]+)\.(.+)$/)
    if (mwMatch) {
      const [, mwName, mwType, configKey] = mwMatch
      if (!middlewareMap.has(mwName)) {
        middlewareMap.set(mwName, { type: mwType, config: {} })
      }
      middlewareMap.get(mwName)!.config[configKey] = value
    }
  }

  for (const name of routerNames) {
    const prefix = `traefik.http.routers.${name}`
    const rule = labels[`${prefix}.rule`] ?? ''
    const entryPointsRaw = labels[`${prefix}.entrypoints`] ?? ''
    const entryPoints = entryPointsRaw ? entryPointsRaw.split(',').map((s) => s.trim()) : []
    const service = labels[`${prefix}.service`] ?? name
    const middlewaresRaw = labels[`${prefix}.middlewares`] ?? ''
    const routerMiddlewares = middlewaresRaw ? middlewaresRaw.split(',').map((s) => s.trim()) : []
    const certResolver = labels[`${prefix}.tls.certresolver`]
    const tls = certResolver !== undefined || labels[`${prefix}.tls`] === 'true'

    routers.push({
      name,
      rule,
      entryPoints,
      service,
      middlewares: routerMiddlewares,
      tls,
      certResolver,
    })
  }

  for (const name of serviceNames) {
    const prefix = `traefik.http.services.${name}`
    const port = labels[`${prefix}.loadbalancer.server.port`]
    const url = labels[`${prefix}.loadbalancer.server.url`]

    services.push({
      name,
      loadBalancerUrl: url ?? (port ? `http://localhost:${port}` : undefined),
    })
  }

  for (const [name, { type, config }] of middlewareMap) {
    middlewares.push({ name, type, config })
  }

  return { routers, services, middlewares }
}
