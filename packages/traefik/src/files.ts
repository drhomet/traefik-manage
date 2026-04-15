import fs from 'node:fs/promises'
import path from 'node:path'
import YAML from 'yaml'
import type { TraefikDynamicConfig, Router, Service, Middleware } from './types'

export async function readDynamicConfigs(dirPath: string): Promise<TraefikDynamicConfig[]> {
  let entries: string[]
  try {
    const dirEntries = await fs.readdir(dirPath)
    entries = dirEntries.filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))
  } catch {
    return []
  }

  const configs: TraefikDynamicConfig[] = []

  for (const file of entries) {
    const filePath = path.join(dirPath, file)
    const content = await fs.readFile(filePath, 'utf-8')
    const parsed = YAML.parse(content)

    if (!parsed?.http) continue

    const services = parseServices(parsed.http.services, filePath)
    const routers = parseRouters(parsed.http.routers, filePath, services)
    const middlewares = parseMiddlewares(parsed.http.middlewares, filePath)

    configs.push({ filePath, routers, services, middlewares })
  }

  return configs
}

function parseRouters(
  routersObj: Record<string, any> | undefined,
  filePath: string,
  services: Service[],
): Router[] {
  if (!routersObj) return []

  const serviceMap = new Map(services.map((s) => [s.name, s]))

  return Object.entries(routersObj).map(([name, cfg]) => {
    const serviceName = cfg.service ?? name
    const linkedService = serviceMap.get(serviceName)

    return {
      name,
      rule: cfg.rule ?? '',
      entryPoints: cfg.entryPoints ?? [],
      service: serviceName,
      middlewares: cfg.middlewares ?? [],
      tls: !!cfg.tls,
      certResolver: cfg.tls?.certResolver,
      source: 'file' as const,
      sourceFile: filePath,
      host: 'local',
      hostType: 'host' as const,
      backendUrls: linkedService?.loadBalancerUrls ?? [],
    }
  })
}

function parseServices(
  servicesObj: Record<string, any> | undefined,
  filePath: string,
): Service[] {
  if (!servicesObj) return []

  return Object.entries(servicesObj).map(([name, cfg]) => {
    const servers = cfg.loadBalancer?.servers ?? []
    const urls = servers.map((s: any) => s.url).filter(Boolean)

    return {
      name,
      loadBalancerUrls: urls,
      source: 'file' as const,
      sourceFile: filePath,
      host: 'local',
      hostType: 'host' as const,
    }
  })
}

function parseMiddlewares(
  middlewaresObj: Record<string, any> | undefined,
  filePath: string,
): Middleware[] {
  if (!middlewaresObj) return []

  return Object.entries(middlewaresObj).map(([name, cfg]) => {
    // The middleware type is the first key in the config object
    const type = Object.keys(cfg)[0] ?? 'unknown'
    const config = cfg[type] ?? {}

    return {
      name,
      type,
      config,
      source: 'file' as const,
      sourceFile: filePath,
      host: 'local',
      hostType: 'host' as const,
    }
  })
}
