/** Source type for a configuration entry */
export type ConfigSource = 'file' | 'docker'

/** Whether this entry comes from the local host or a remote daemon */
export type HostType = 'host' | 'daemon'

export interface Router {
  name: string
  rule: string
  entryPoints: string[]
  service: string
  middlewares: string[]
  tls: boolean
  certResolver?: string
  source: ConfigSource
  sourceFile?: string
  host: string // "local" or daemon host name
  hostType: HostType
  /** Resolved backend URLs from the linked service */
  backendUrls: string[]
}

export interface Service {
  name: string
  loadBalancerUrls: string[]
  source: ConfigSource
  sourceFile?: string
  host: string
  hostType: HostType
}

export interface Middleware {
  name: string
  type: string
  config: Record<string, unknown>
  source: ConfigSource
  sourceFile?: string
  host: string
  hostType: HostType
}

/** Parsed dynamic config from a single YAML file */
export interface TraefikDynamicConfig {
  filePath: string
  routers: Router[]
  services: Service[]
  middlewares: Middleware[]
}

/** Merged configuration from all sources */
export interface UnifiedConfig {
  routers: Router[]
  services: Service[]
  middlewares: Middleware[]
}
