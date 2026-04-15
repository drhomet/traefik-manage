import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchRouters, fetchServices, fetchMiddlewares } from '../api'

// Mock fetch at system boundary
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

describe('fetchRouters', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it('fetches routers from Traefik API and normalizes them', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ([
        {
          name: 'myapp@docker',
          rule: 'Host(`myapp.example.com`)',
          entryPoints: ['websecure'],
          service: 'myapp@docker',
          middlewares: ['auth@docker'],
          tls: { certResolver: 'letsencrypt' },
          status: 'enabled',
          using: ['websecure'],
          provider: 'docker',
        },
      ]),
    })

    const routers = await fetchRouters('http://traefik:8080')

    expect(routers).toHaveLength(1)
    expect(routers[0]).toMatchObject({
      name: 'myapp@docker',
      rule: 'Host(`myapp.example.com`)',
      entryPoints: ['websecure'],
      service: 'myapp@docker',
      tls: true,
      certResolver: 'letsencrypt',
      source: 'docker',
    })
    expect(mockFetch).toHaveBeenCalledWith('http://traefik:8080/api/http/routers')
  })
})

describe('fetchServices', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it('fetches services from Traefik API', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ([
        {
          name: 'myapp@docker',
          loadBalancer: {
            servers: [{ url: 'http://172.18.0.5:3000' }],
          },
          status: 'enabled',
          provider: 'docker',
        },
      ]),
    })

    const services = await fetchServices('http://traefik:8080')

    expect(services).toHaveLength(1)
    expect(services[0]).toMatchObject({
      name: 'myapp@docker',
      loadBalancerUrls: ['http://172.18.0.5:3000'],
      source: 'docker',
    })
  })
})

describe('fetchMiddlewares', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it('fetches middlewares from Traefik API', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ([
        {
          name: 'auth@docker',
          type: 'headers',
          status: 'enabled',
          headers: {
            customRequestHeaders: { 'X-Forwarded-User': 'admin' },
          },
        },
      ]),
    })

    const middlewares = await fetchMiddlewares('http://traefik:8080')

    expect(middlewares).toHaveLength(1)
    expect(middlewares[0]).toMatchObject({
      name: 'auth@docker',
      type: 'headers',
      source: 'docker',
    })
  })
})
