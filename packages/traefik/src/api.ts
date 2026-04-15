import type { Router, Service, Middleware } from './types'

export async function fetchRouters(apiUrl: string): Promise<Router[]> {
  const res = await fetch(`${apiUrl}/api/http/routers`)
  const data: any[] = await res.json()

  return data.map((r) => ({
    name: r.name,
    rule: r.rule ?? '',
    entryPoints: r.entryPoints ?? [],
    service: r.service ?? '',
    middlewares: r.middlewares ?? [],
    tls: !!r.tls,
    certResolver: r.tls?.certResolver,
    source: 'docker' as const,
    host: 'local',
    hostType: 'host' as const,
    backendUrls: [],
  }))
}

export async function fetchServices(apiUrl: string): Promise<Service[]> {
  const res = await fetch(`${apiUrl}/api/http/services`)
  const data: any[] = await res.json()

  return data.map((s) => {
    const servers = s.loadBalancer?.servers ?? []
    const urls = servers.map((srv: any) => srv.url).filter(Boolean)

    return {
      name: s.name,
      loadBalancerUrls: urls,
      source: 'docker' as const,
      host: 'local',
    hostType: 'host' as const,
    }
  })
}

export async function fetchMiddlewares(apiUrl: string): Promise<Middleware[]> {
  const res = await fetch(`${apiUrl}/api/http/middlewares`)
  const data: any[] = await res.json()

  return data.map((m) => ({
    name: m.name,
    type: m.type ?? 'unknown',
    config: Object.fromEntries(
      Object.entries(m).filter(([key]) => !['name', 'type', 'status', 'provider', 'usedBy'].includes(key)),
    ),
    source: 'docker' as const,
    host: 'local',
    hostType: 'host' as const,
  }))
}
