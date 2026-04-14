import { orgProcedure } from '../orpc'
import {
  fetchRouters,
  fetchServices,
  fetchMiddlewares,
  readDynamicConfigs,
  mergeConfigs,
} from '@traefik-manage/traefik'
import type { Router, Service, Middleware } from '@traefik-manage/traefik'
import { getTraefikContainers } from '@traefik-manage/docker'
import type { TraefikContainer } from '@traefik-manage/docker'

// ---------------------------------------------------------------------------
// Docker → unified type converters
// ---------------------------------------------------------------------------

function dockerContainersToRouters(containers: TraefikContainer[]): Router[] {
  return containers.flatMap((c) =>
    c.config.routers.map((r) => ({
      name: r.name,
      rule: r.rule,
      entryPoints: r.entryPoints,
      service: r.service,
      middlewares: r.middlewares,
      tls: r.tls,
      certResolver: r.certResolver,
      source: 'docker' as const,
      sourceFile: c.name, // container name as sourceFile for display
    })),
  )
}

function dockerContainersToServices(containers: TraefikContainer[]): Service[] {
  return containers.flatMap((c) =>
    c.config.services.map((s) => ({
      name: s.name,
      loadBalancerUrls: s.loadBalancerUrl ? [s.loadBalancerUrl] : [],
      source: 'docker' as const,
      sourceFile: c.name,
    })),
  )
}

function dockerContainersToMiddlewares(containers: TraefikContainer[]): Middleware[] {
  return containers.flatMap((c) =>
    c.config.middlewares.map((m) => ({
      name: m.name,
      type: m.type,
      config: m.config,
      source: 'docker' as const,
      sourceFile: c.name,
    })),
  )
}

// ---------------------------------------------------------------------------
// Shared helper: fetch all sources for an org
// ---------------------------------------------------------------------------

async function fetchAllSources(settings: {
  traefikApiUrl: string | null
  configDirPath: string | null
}) {
  const sources: { routers: Router[]; services: Service[]; middlewares: Middleware[] }[] = []
  const warnings: string[] = []

  // 1. Traefik API source
  if (settings.traefikApiUrl) {
    try {
      const [routers, services, middlewares] = await Promise.all([
        fetchRouters(settings.traefikApiUrl),
        fetchServices(settings.traefikApiUrl),
        fetchMiddlewares(settings.traefikApiUrl),
      ])
      sources.push({ routers, services, middlewares })
    } catch (err) {
      warnings.push(
        `API: ${err instanceof Error ? err.message : 'Failed to fetch from Traefik API'}`,
      )
    }
  }

  // 2. File provider source (#9)
  if (settings.configDirPath) {
    try {
      const fileConfigs = await readDynamicConfigs(settings.configDirPath)
      for (const fc of fileConfigs) {
        sources.push({
          routers: fc.routers,
          services: fc.services,
          middlewares: fc.middlewares,
        })
      }
    } catch (err) {
      warnings.push(
        `File: ${err instanceof Error ? err.message : 'Failed to read config directory'}`,
      )
    }
  }

  // 3. Local Docker source (#10)
  try {
    const containers = await getTraefikContainers()
    if (containers.length > 0) {
      sources.push({
        routers: dockerContainersToRouters(containers),
        services: dockerContainersToServices(containers),
        middlewares: dockerContainersToMiddlewares(containers),
      })
    }
  } catch {
    // Docker socket unavailable — silently skip, not an error for most setups
  }

  const merged = mergeConfigs(sources)
  return { merged, warnings }
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

export const traefikRouter = {
  routers: orgProcedure.handler(async ({ context, input }) => {
    const settings = await context.db.query.connectionSettings.findFirst({
      where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
    })

    if (!settings?.traefikApiUrl && !settings?.configDirPath) {
      return { routers: [], error: 'No Traefik API URL configured' }
    }

    const { merged, warnings } = await fetchAllSources(settings)
    return {
      routers: merged.routers,
      error: warnings.length > 0 ? warnings.join('; ') : null,
    }
  }),

  services: orgProcedure.handler(async ({ context, input }) => {
    const settings = await context.db.query.connectionSettings.findFirst({
      where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
    })

    if (!settings?.traefikApiUrl && !settings?.configDirPath) {
      return { services: [], error: 'No Traefik API URL configured' }
    }

    const { merged, warnings } = await fetchAllSources(settings)
    return {
      services: merged.services,
      error: warnings.length > 0 ? warnings.join('; ') : null,
    }
  }),

  middlewares: orgProcedure.handler(async ({ context, input }) => {
    const settings = await context.db.query.connectionSettings.findFirst({
      where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
    })

    if (!settings?.traefikApiUrl && !settings?.configDirPath) {
      return { middlewares: [], error: 'No Traefik API URL configured' }
    }

    const { merged, warnings } = await fetchAllSources(settings)
    return {
      middlewares: merged.middlewares,
      error: warnings.length > 0 ? warnings.join('; ') : null,
    }
  }),
}
