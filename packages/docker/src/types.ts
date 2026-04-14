/** Raw container from Docker API */
export interface Container {
  Id: string
  Names: string[]
  Image: string
  State: string
  Status: string
  Labels: Record<string, string>
}

/** Container with parsed Traefik labels */
export interface TraefikContainer {
  id: string
  name: string
  image: string
  state: string
  config: TraefikConfig
}

/** Parsed Traefik configuration from Docker labels */
export interface TraefikConfig {
  routers: TraefikRouter[]
  services: TraefikService[]
  middlewares: TraefikMiddleware[]
}

export interface TraefikRouter {
  name: string
  rule: string
  entryPoints: string[]
  service: string
  middlewares: string[]
  tls: boolean
  certResolver?: string
}

export interface TraefikService {
  name: string
  loadBalancerUrl?: string
}

export interface TraefikMiddleware {
  name: string
  type: string
  config: Record<string, unknown>
}
