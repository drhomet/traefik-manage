/**
 * YAML config editor — comment-preserving CRUD for Traefik dynamic config files.
 *
 * Uses `yaml` package's `parseDocument()` which preserves comments, formatting,
 * and ordering when round-tripping YAML.
 */
import fs from 'node:fs/promises'
import { parseDocument, Document, YAMLMap } from 'yaml'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface RouterInput {
  name: string
  rule: string
  entryPoints: string[]
  service: string
  middlewares?: string[]
  tls?: { certResolver: string } | null
}

export interface ServiceInput {
  name: string
  url: string
}

export interface AddRouterServiceInput {
  router: RouterInput
  service: ServiceInput
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

async function readDocument(filePath: string): Promise<Document> {
  try {
    const content = await fs.readFile(filePath, 'utf-8')
    return parseDocument(content)
  } catch (err: any) {
    if (err?.code === 'ENOENT') {
      // File doesn't exist yet — start with a block-style empty document
      const doc = new Document({ http: { routers: {}, services: {} } })
      return doc
    }
    throw err
  }
}

async function writeDocument(filePath: string, doc: Document): Promise<void> {
  // Force all nodes to block style before writing
  forceBlockStyle(doc)
  const output = doc.toString({ lineWidth: 0 })
  // Write to temp file, then atomically rename
  const tmpPath = filePath + '.tmp'
  await fs.writeFile(tmpPath, output, 'utf-8')
  await fs.rename(tmpPath, filePath)
}

/** Recursively set all maps/sequences to block style */
function forceBlockStyle(node: any): void {
  if (!node || typeof node !== 'object') return
  if (node.flow != null) node.flow = false
  if (node.items) {
    for (const item of node.items) {
      if (item.key) forceBlockStyle(item.key)
      if (item.value) forceBlockStyle(item.value)
      forceBlockStyle(item)
    }
  }
  if (node.contents) forceBlockStyle(node.contents)
}

/** Ensure http.routers map exists in the document */
function ensureRoutersMap(doc: Document): YAMLMap {
  let http = doc.get('http') as YAMLMap | undefined
  if (!http) {
    doc.set('http', {})
    http = doc.get('http') as YAMLMap
  }
  let routers = (http as any).get?.('routers') as YAMLMap | undefined
  if (!routers) {
    ;(http as any).set?.('routers', {})
    routers = (http as any).get('routers') as YAMLMap
  }
  return routers
}

/** Ensure http.services map exists in the document */
function ensureServicesMap(doc: Document): YAMLMap {
  let http = doc.get('http') as YAMLMap | undefined
  if (!http) {
    doc.set('http', {})
    http = doc.get('http') as YAMLMap
  }
  let services = (http as any).get?.('services') as YAMLMap | undefined
  if (!services) {
    ;(http as any).set?.('services', {})
    services = (http as any).get('services') as YAMLMap
  }
  return services
}

/** Build a router config object from input */
function buildRouterConfig(input: RouterInput): Record<string, any> {
  const cfg: Record<string, any> = {
    entryPoints: input.entryPoints,
    rule: input.rule,
    service: input.service,
  }
  if (input.middlewares && input.middlewares.length > 0) {
    cfg.middlewares = input.middlewares
  }
  if (input.tls) {
    cfg.tls = { certResolver: input.tls.certResolver }
  }
  return cfg
}

/** Build a service config object from input */
function buildServiceConfig(url: string): Record<string, any> {
  return {
    loadBalancer: {
      servers: [{ url }],
    },
  }
}

// ---------------------------------------------------------------------------
// List available YAML files in a config directory
// ---------------------------------------------------------------------------

export async function listConfigFiles(dirPath: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(dirPath)
    return entries
      .filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))
      .sort()
  } catch {
    return []
  }
}

// ---------------------------------------------------------------------------
// ADD router + service (together)
// ---------------------------------------------------------------------------

export async function addRouterAndService(
  filePath: string,
  input: AddRouterServiceInput,
): Promise<void> {
  const doc = await readDocument(filePath)

  // Check for name collisions
  const routersMap = ensureRoutersMap(doc)
  if ((routersMap as any).get(input.router.name) != null) {
    throw new Error(`Router "${input.router.name}" already exists in ${filePath}`)
  }

  const servicesMap = ensureServicesMap(doc)
  if ((servicesMap as any).get(input.service.name) != null) {
    throw new Error(`Service "${input.service.name}" already exists in ${filePath}`)
  }

  // Add router
  const routerCfg = buildRouterConfig(input.router)
  ;(routersMap as any).set(input.router.name, routerCfg)

  // Add service
  const serviceCfg = buildServiceConfig(input.service.url)
  ;(servicesMap as any).set(input.service.name, serviceCfg)

  await writeDocument(filePath, doc)
}

// ---------------------------------------------------------------------------
// UPDATE router (and optionally its service's URL)
// ---------------------------------------------------------------------------

export async function updateRouter(
  filePath: string,
  originalName: string,
  input: RouterInput,
  serviceUrl?: string,
): Promise<void> {
  const doc = await readDocument(filePath)
  const routersMap = ensureRoutersMap(doc)

  if ((routersMap as any).get(originalName) == null) {
    throw new Error(`Router "${originalName}" not found in ${filePath}`)
  }

  if (originalName !== input.name) {
    // Rename: must delete + recreate (comments on the key will be lost)
    ;(routersMap as any).delete(originalName)
    const routerCfg = buildRouterConfig(input)
    ;(routersMap as any).set(input.name, routerCfg)
  } else {
    // In-place update: replace the value but keep the key (preserves attached comments)
    const routerCfg = buildRouterConfig(input)
    ;(routersMap as any).set(input.name, routerCfg)
  }

  // Update service URL if provided
  if (serviceUrl && input.service) {
    const servicesMap = ensureServicesMap(doc)
    const serviceCfg = buildServiceConfig(serviceUrl)
    ;(servicesMap as any).set(input.service, serviceCfg)
  }

  await writeDocument(filePath, doc)
}

// ---------------------------------------------------------------------------
// DELETE router (and optionally its orphaned service)
// ---------------------------------------------------------------------------

export async function deleteRouter(
  filePath: string,
  routerName: string,
  deleteOrphanedService?: boolean,
): Promise<void> {
  const doc = await readDocument(filePath)
  const routersMap = ensureRoutersMap(doc)

  const routerCfg = (routersMap as any).get(routerName)
  if (routerCfg == null) {
    throw new Error(`Router "${routerName}" not found in ${filePath}`)
  }

  // Get the service name before deleting
  const serviceName = routerCfg?.service ?? routerName

  // Delete router
  ;(routersMap as any).delete(routerName)

  // Check if any other router still references this service
  if (deleteOrphanedService && serviceName) {
    let serviceStillUsed = false
    const items = (routersMap as any).items ?? []
    for (const item of items) {
      const val = item.value?.toJSON?.() ?? item.value
      if (val?.service === serviceName) {
        serviceStillUsed = true
        break
      }
    }

    if (!serviceStillUsed) {
      const servicesMap = ensureServicesMap(doc)
      ;(servicesMap as any).delete(serviceName)
    }
  }

  await writeDocument(filePath, doc)
}

// ---------------------------------------------------------------------------
// UPDATE service URL only
// ---------------------------------------------------------------------------

export async function updateServiceUrl(
  filePath: string,
  serviceName: string,
  newUrl: string,
): Promise<void> {
  const doc = await readDocument(filePath)
  const servicesMap = ensureServicesMap(doc)

  if ((servicesMap as any).get(serviceName) == null) {
    throw new Error(`Service "${serviceName}" not found in ${filePath}`)
  }

  ;(servicesMap as any).delete(serviceName)
  const serviceCfg = buildServiceConfig(newUrl)
  ;(servicesMap as any).set(serviceName, serviceCfg)

  await writeDocument(filePath, doc)
}
