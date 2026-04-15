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
// Docker → unified type converters (used for both local Docker + daemon)
// ---------------------------------------------------------------------------

function containersToRouters(containers: TraefikContainer[], source: 'docker' | 'daemon', label: string): Router[] {
  return containers.flatMap((c) =>
    c.config.routers.map((r) => ({
      name: r.name,
      rule: r.rule,
      entryPoints: r.entryPoints,
      service: r.service,
      middlewares: r.middlewares,
      tls: r.tls,
      certResolver: r.certResolver,
      source,
      sourceFile: `${label}/${c.name}`,
    })),
  )
}

function containersToServices(containers: TraefikContainer[], source: 'docker' | 'daemon', label: string): Service[] {
  return containers.flatMap((c) =>
    c.config.services.map((s) => ({
      name: s.name,
      loadBalancerUrls: s.loadBalancerUrl ? [s.loadBalancerUrl] : [],
      source,
      sourceFile: `${label}/${c.name}`,
    })),
  )
}

function containersToMiddlewares(containers: TraefikContainer[], source: 'docker' | 'daemon', label: string): Middleware[] {
  return containers.flatMap((c) =>
    c.config.middlewares.map((m) => ({
      name: m.name,
      type: m.type,
      config: m.config,
      source,
      sourceFile: `${label}/${c.name}`,
    })),
  )
}

// ---------------------------------------------------------------------------
// Shared helper: fetch all sources for an org
// ---------------------------------------------------------------------------

type SourceGroup = { routers: Router[]; services: Service[]; middlewares: Middleware[] }

async function fetchAllSources(
  db: any,
  organizationId: string,
  settings: { traefikApiUrl: string | null; configDirPath: string | null },
) {
  const sources: SourceGroup[] = []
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
        routers: containersToRouters(containers, 'docker', 'local'),
        services: containersToServices(containers, 'docker', 'local'),
        middlewares: containersToMiddlewares(containers, 'docker', 'local'),
      })
    }
  } catch {
    // Docker socket unavailable — silently skip
  }

  // 4. Daemon cached state (#11)
  try {
    const daemons = await db.query.daemonHost.findMany({
      where: (fields: any, ops: any) => ops.eq(fields.organizationId, organizationId),
      with: { cachedState: true },
    })

    for (const daemon of daemons) {
      if (!daemon.cachedState?.containersJson) continue
      try {
        const containers: TraefikContainer[] = JSON.parse(daemon.cachedState.containersJson)
        if (containers.length > 0) {
          sources.push({
            routers: containersToRouters(containers, 'daemon', daemon.name),
            services: containersToServices(containers, 'daemon', daemon.name),
            middlewares: containersToMiddlewares(containers, 'daemon', daemon.name),
          })
        }
      } catch {
        // Invalid JSON in cache — skip
      }
    }
  } catch {
    // Table might not exist yet — skip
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

    const { merged, warnings } = await fetchAllSources(
      context.db,
      input.organizationId,
      settings ?? { traefikApiUrl: null, configDirPath: null },
    )

    if (merged.routers.length === 0 && !settings?.traefikApiUrl && !settings?.configDirPath) {
      return { routers: [], error: 'No Traefik API URL or config directory configured' }
    }

    return {
      routers: merged.routers,
      error: warnings.length > 0 ? warnings.join('; ') : null,
    }
  }),

  services: orgProcedure.handler(async ({ context, input }) => {
    const settings = await context.db.query.connectionSettings.findFirst({
      where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
    })

    const { merged, warnings } = await fetchAllSources(
      context.db,
      input.organizationId,
      settings ?? { traefikApiUrl: null, configDirPath: null },
    )

    if (merged.services.length === 0 && !settings?.traefikApiUrl && !settings?.configDirPath) {
      return { services: [], error: 'No Traefik API URL or config directory configured' }
    }

    return {
      services: merged.services,
      error: warnings.length > 0 ? warnings.join('; ') : null,
    }
  }),

  middlewares: orgProcedure.handler(async ({ context, input }) => {
    const settings = await context.db.query.connectionSettings.findFirst({
      where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
    })

    const { merged, warnings } = await fetchAllSources(
      context.db,
      input.organizationId,
      settings ?? { traefikApiUrl: null, configDirPath: null },
    )

    if (merged.middlewares.length === 0 && !settings?.traefikApiUrl && !settings?.configDirPath) {
      return { middlewares: [], error: 'No Traefik API URL or config directory configured' }
    }

    return {
      middlewares: merged.middlewares,
      error: warnings.length > 0 ? warnings.join('; ') : null,
    }
  }),

  /** Summary counts for the dashboard cards (#12) */
  summary: orgProcedure.handler(async ({ context, input }) => {
    const settings = await context.db.query.connectionSettings.findFirst({
      where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
    })

    const { merged } = await fetchAllSources(
      context.db,
      input.organizationId,
      settings ?? { traefikApiUrl: null, configDirPath: null },
    )

    const countBySource = (items: { source: string }[]) => {
      const counts: Record<string, number> = {}
      for (const item of items) {
        counts[item.source] = (counts[item.source] ?? 0) + 1
      }
      return counts
    }

    return {
      routers: { total: merged.routers.length, bySource: countBySource(merged.routers) },
      services: { total: merged.services.length, bySource: countBySource(merged.services) },
      middlewares: { total: merged.middlewares.length, bySource: countBySource(merged.middlewares) },
    }
  }),
}
