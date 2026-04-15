import { orgProcedure, protectedProcedure, orgMiddleware } from '../orpc'
import { z } from 'zod'
import {
  fetchRouters,
  fetchServices,
  fetchMiddlewares,
  readDynamicConfigs,
  mergeConfigs,
  addRouterAndService,
  updateRouter as updateRouterYaml,
  deleteRouter as deleteRouterYaml,
  listConfigFiles,
} from '@traefik-manage/traefik'
import type { Router, Service, Middleware, HostType } from '@traefik-manage/traefik'
import { getTraefikContainers } from '@traefik-manage/docker'
import type { TraefikContainer } from '@traefik-manage/docker'
import path from 'node:path'
import fs from 'node:fs/promises'

const DEFAULT_CONFIG_DIR = path.resolve('config')
const DEFAULT_CONFIG_FILE = 'traefik-manage.yml'

/** Get the config dir — uses connection settings if set, otherwise falls back to ./config */
async function getConfigDir(
  db: any,
  organizationId: string,
): Promise<string> {
  const settings = await db.query.connectionSettings.findFirst({
    where: (fields: any, ops: any) => ops.eq(fields.organizationId, organizationId),
  })
  const dir = settings?.configDirPath || DEFAULT_CONFIG_DIR
  // Ensure it exists
  await fs.mkdir(dir, { recursive: true })
  return dir
}

// ---------------------------------------------------------------------------
// Docker containers → unified types (used for local Docker + daemon hosts)
// ---------------------------------------------------------------------------

function containersToRouters(containers: TraefikContainer[], host: string, hostType: HostType): Router[] {
  // Build a service map for resolving backend URLs
  const serviceUrls = new Map<string, string[]>()
  for (const c of containers) {
    for (const s of c.config.services) {
      serviceUrls.set(s.name, s.loadBalancerUrl ? [s.loadBalancerUrl] : [])
    }
  }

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
      sourceFile: c.name,
      host,
      hostType,
      backendUrls: serviceUrls.get(r.service) ?? [],
    })),
  )
}

function containersToServices(containers: TraefikContainer[], host: string, hostType: HostType): Service[] {
  return containers.flatMap((c) =>
    c.config.services.map((s) => ({
      name: s.name,
      loadBalancerUrls: s.loadBalancerUrl ? [s.loadBalancerUrl] : [],
      source: 'docker' as const,
      sourceFile: c.name,
      host,
      hostType,
    })),
  )
}

function containersToMiddlewares(containers: TraefikContainer[], host: string, hostType: HostType): Middleware[] {
  return containers.flatMap((c) =>
    c.config.middlewares.map((m) => ({
      name: m.name,
      type: m.type,
      config: m.config,
      source: 'docker' as const,
      sourceFile: c.name,
      host,
      hostType,
    })),
  )
}

// ---------------------------------------------------------------------------
// Shared: fetch all sources for an org
// ---------------------------------------------------------------------------

type SourceGroup = { routers: Router[]; services: Service[]; middlewares: Middleware[] }

async function fetchAllSources(
  db: any,
  organizationId: string,
  settings: { traefikApiUrl: string | null; configDirPath: string | null },
) {
  const sources: SourceGroup[] = []
  const warnings: string[] = []
  const hosts: string[] = ['local']

  // 1. Traefik API source (live status from Traefik instance)
  if (settings.traefikApiUrl) {
    try {
      const [apiRouters, apiServices, apiMiddlewares] = await Promise.all([
        fetchRouters(settings.traefikApiUrl),
        fetchServices(settings.traefikApiUrl),
        fetchMiddlewares(settings.traefikApiUrl),
      ])
      // Resolve backend URLs for API routers
      const svcMap = new Map(apiServices.map((s) => [s.name, s.loadBalancerUrls]))
      for (const r of apiRouters) {
        r.backendUrls = svcMap.get(r.service) ?? []
      }
      sources.push({ routers: apiRouters, services: apiServices, middlewares: apiMiddlewares })
    } catch (err) {
      warnings.push(
        `API: ${err instanceof Error ? err.message : 'Failed to fetch from Traefik API'}`,
      )
    }
  }

  // 2. File provider source (use configured dir, or fall back to default)
  const configDir = settings.configDirPath || DEFAULT_CONFIG_DIR
  try {
    const fileConfigs = await readDynamicConfigs(configDir)
    for (const fc of fileConfigs) {
      sources.push({
        routers: fc.routers,
        services: fc.services,
        middlewares: fc.middlewares,
      })
    }
  } catch (err) {
    // Only warn if a dir was explicitly configured and failed
    if (settings.configDirPath) {
      warnings.push(
        `File: ${err instanceof Error ? err.message : 'Failed to read config directory'}`,
      )
    }
  }

  // 3. Local Docker source
  try {
    const containers = await getTraefikContainers()
    if (containers.length > 0) {
      sources.push({
        routers: containersToRouters(containers, 'local', 'host'),
        services: containersToServices(containers, 'local', 'host'),
        middlewares: containersToMiddlewares(containers, 'local', 'host'),
      })
    }
  } catch {
    // Docker socket unavailable — silently skip
  }

  // 4. Daemon hosts (remote Docker)
  try {
    const daemons = await db.query.daemonHost.findMany({
      where: (fields: any, ops: any) => ops.eq(fields.organizationId, organizationId),
      with: { cachedState: true },
    })

    for (const daemon of daemons) {
      hosts.push(daemon.name)
      if (!daemon.cachedState?.containersJson) continue
      try {
        const containers: TraefikContainer[] = JSON.parse(daemon.cachedState.containersJson)
        if (containers.length > 0) {
          sources.push({
            routers: containersToRouters(containers, daemon.name, 'daemon'),
            services: containersToServices(containers, daemon.name, 'daemon'),
            middlewares: containersToMiddlewares(containers, daemon.name, 'daemon'),
          })
        }
      } catch {
        // Invalid JSON — skip
      }
    }
  } catch {
    // Table might not exist yet — skip
  }

  const merged = mergeConfigs(sources)
  return { merged, warnings, hosts }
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

  /** List YAML config files available for editing */
  configFiles: orgProcedure.handler(async ({ context, input }) => {
    const dirPath = await getConfigDir(context.db, input.organizationId)
    const files = await listConfigFiles(dirPath)
    return { files, dirPath }
  }),

  /** Add a new router + service to a YAML file */
  addRouter: protectedProcedure
    .input(
      z.object({
        organizationId: z.string(),
        fileName: z.string().optional(),
        routerName: z.string(),
        rule: z.string(),
        entryPoints: z.array(z.string()),
        serviceName: z.string(),
        serviceUrl: z.string(),
        middlewares: z.array(z.string()).optional(),
        certResolver: z.string().optional(),
      }),
    )
    .use(orgMiddleware)
    .handler(async ({ context, input }) => {
      const dirPath = await getConfigDir(context.db, input.organizationId)
      const filePath = path.join(dirPath, input.fileName || DEFAULT_CONFIG_FILE)

      await addRouterAndService(filePath, {
        router: {
          name: input.routerName,
          rule: input.rule,
          entryPoints: input.entryPoints,
          service: input.serviceName,
          middlewares: input.middlewares,
          tls: input.certResolver ? { certResolver: input.certResolver } : null,
        },
        service: {
          name: input.serviceName,
          url: input.serviceUrl,
        },
      })

      return { success: true }
    }),

  /** Update an existing router (and optionally its service URL) */
  updateRouter: protectedProcedure
    .input(
      z.object({
        organizationId: z.string(),
        fileName: z.string(),
        originalName: z.string(),
        routerName: z.string(),
        rule: z.string(),
        entryPoints: z.array(z.string()),
        serviceName: z.string(),
        serviceUrl: z.string().optional(),
        middlewares: z.array(z.string()).optional(),
        certResolver: z.string().optional(),
      }),
    )
    .use(orgMiddleware)
    .handler(async ({ context, input }) => {
      const dirPath = await getConfigDir(context.db, input.organizationId)
      const filePath = path.join(dirPath, input.fileName)

      await updateRouterYaml(
        filePath,
        input.originalName,
        {
          name: input.routerName,
          rule: input.rule,
          entryPoints: input.entryPoints,
          service: input.serviceName,
          middlewares: input.middlewares,
          tls: input.certResolver ? { certResolver: input.certResolver } : null,
        },
        input.serviceUrl,
      )

      return { success: true }
    }),

  /** Delete a router (and optionally its orphaned service) */
  deleteRouter: protectedProcedure
    .input(
      z.object({
        organizationId: z.string(),
        fileName: z.string(),
        routerName: z.string(),
        deleteOrphanedService: z.boolean().optional(),
      }),
    )
    .use(orgMiddleware)
    .handler(async ({ context, input }) => {
      const dirPath = await getConfigDir(context.db, input.organizationId)
      const filePath = path.join(dirPath, input.fileName)
      await deleteRouterYaml(filePath, input.routerName, input.deleteOrphanedService ?? true)

      return { success: true }
    }),

  /** Summary counts + available hosts for the dashboard */
  summary: orgProcedure.handler(async ({ context, input }) => {
    const settings = await context.db.query.connectionSettings.findFirst({
      where: (fields, ops) => ops.eq(fields.organizationId, input.organizationId),
    })

    const { merged, hosts } = await fetchAllSources(
      context.db,
      input.organizationId,
      settings ?? { traefikApiUrl: null, configDirPath: null },
    )

    const countByHost = (items: { host: string }[]) => {
      const counts: Record<string, number> = {}
      for (const item of items) {
        counts[item.host] = (counts[item.host] ?? 0) + 1
      }
      return counts
    }

    return {
      hosts,
      routers: { total: merged.routers.length, byHost: countByHost(merged.routers) },
      services: { total: merged.services.length, byHost: countByHost(merged.services) },
      middlewares: { total: merged.middlewares.length, byHost: countByHost(merged.middlewares) },
    }
  }),
}
