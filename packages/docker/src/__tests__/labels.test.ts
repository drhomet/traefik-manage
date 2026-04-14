import { describe, it, expect } from 'vitest'
import { parseTraefikLabels } from '../labels'

describe('parseTraefikLabels', () => {
  it('parses a basic router with rule and entrypoints', () => {
    const labels = {
      'traefik.enable': 'true',
      'traefik.http.routers.myapp.rule': 'Host(`myapp.example.com`)',
      'traefik.http.routers.myapp.entrypoints': 'websecure',
      'traefik.http.routers.myapp.tls.certresolver': 'letsencrypt',
      'traefik.http.services.myapp.loadbalancer.server.port': '8080',
    }

    const config = parseTraefikLabels(labels)

    expect(config.routers).toHaveLength(1)
    expect(config.routers[0]).toEqual({
      name: 'myapp',
      rule: 'Host(`myapp.example.com`)',
      entryPoints: ['websecure'],
      service: 'myapp',
      middlewares: [],
      tls: true,
      certResolver: 'letsencrypt',
    })

    expect(config.services).toHaveLength(1)
    expect(config.services[0]).toEqual({
      name: 'myapp',
      loadBalancerUrl: 'http://localhost:8080',
    })
  })

  it('parses router with middlewares reference', () => {
    const labels = {
      'traefik.enable': 'true',
      'traefik.http.routers.myapp.rule': 'Host(`myapp.example.com`)',
      'traefik.http.routers.myapp.entrypoints': 'websecure',
      'traefik.http.routers.myapp.middlewares': 'auth-headers,rate-limit',
      'traefik.http.routers.myapp.tls': 'true',
      'traefik.http.services.myapp.loadbalancer.server.port': '3000',
    }

    const config = parseTraefikLabels(labels)

    expect(config.routers[0].middlewares).toEqual(['auth-headers', 'rate-limit'])
    expect(config.routers[0].tls).toBe(true)
    expect(config.routers[0].certResolver).toBeUndefined()
  })

  it('parses middleware definitions from labels', () => {
    const labels = {
      'traefik.enable': 'true',
      'traefik.http.middlewares.auth-headers.headers.customrequestheaders.X-Forwarded-User': 'admin',
      'traefik.http.middlewares.rate-limit.ratelimit.average': '100',
      'traefik.http.middlewares.rate-limit.ratelimit.burst': '50',
    }

    const config = parseTraefikLabels(labels)

    expect(config.middlewares).toHaveLength(2)
    const authMw = config.middlewares.find((m) => m.name === 'auth-headers')
    expect(authMw).toBeDefined()
    expect(authMw!.type).toBe('headers')

    const rateMw = config.middlewares.find((m) => m.name === 'rate-limit')
    expect(rateMw).toBeDefined()
    expect(rateMw!.type).toBe('ratelimit')
  })

  it('returns empty config for container with no traefik labels', () => {
    const labels = {
      'com.docker.compose.project': 'myproject',
      'maintainer': 'someone',
    }

    const config = parseTraefikLabels(labels)

    expect(config.routers).toHaveLength(0)
    expect(config.services).toHaveLength(0)
    expect(config.middlewares).toHaveLength(0)
  })

  it('parses multiple routers from same container', () => {
    const labels = {
      'traefik.enable': 'true',
      'traefik.http.routers.web.rule': 'Host(`web.example.com`)',
      'traefik.http.routers.web.entrypoints': 'websecure',
      'traefik.http.routers.api.rule': 'Host(`api.example.com`)',
      'traefik.http.routers.api.entrypoints': 'websecure',
      'traefik.http.services.web.loadbalancer.server.port': '3000',
      'traefik.http.services.api.loadbalancer.server.port': '4000',
    }

    const config = parseTraefikLabels(labels)

    expect(config.routers).toHaveLength(2)
    expect(config.services).toHaveLength(2)
    const routerNames = config.routers.map((r) => r.name).sort()
    expect(routerNames).toEqual(['api', 'web'])
  })
})
