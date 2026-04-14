/** Source type for a configuration entry */
export type ConfigSource = 'file' | 'docker' | 'daemon' | 'api'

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
}

export interface Service {
  name: string
  loadBalancerUrls: string[]
  source: ConfigSource
  sourceFile?: string
}

export interface Middleware {
  name: string
  type: string
  config: Record<string, unknown>
  source: ConfigSource
  sourceFile?: string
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
