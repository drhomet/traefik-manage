import { describe, it, expect } from 'vitest'
import { mergeConfigs } from '../merge'
import type { Router, Service, Middleware } from '../types'

describe('mergeConfigs', () => {
  it('merges routers, services and middlewares from multiple sources', () => {
    const fileRouters: Router[] = [
      {
        name: 'myapp',
        rule: 'Host(`myapp.example.com`)',
        entryPoints: ['websecure'],
        service: 'myapp',
        middlewares: [],
        tls: true,
        source: 'file',
        sourceFile: '/config/dynamic/myapp.yml',
        host: 'local',
        hostType: 'host' as const,
        backendUrls: ['http://myapp:3000'],
      },
    ]
    const dockerRouters: Router[] = [
      {
        name: 'api',
        rule: 'Host(`api.example.com`)',
        entryPoints: ['websecure'],
        service: 'api',
        middlewares: [],
        tls: true,
        source: 'docker',
        host: 'local',
        hostType: 'host' as const,
        backendUrls: ['http://172.18.0.5:4000'],
      },
    ]

    const fileServices: Service[] = [
      { name: 'myapp', loadBalancerUrls: ['http://myapp:3000'], source: 'file', host: 'local', hostType: 'host' },
    ]
    const dockerServices: Service[] = [
      { name: 'api', loadBalancerUrls: ['http://172.18.0.5:4000'], source: 'docker', host: 'local', hostType: 'host' },
    ]

    const result = mergeConfigs([
      { routers: fileRouters, services: fileServices, middlewares: [] },
      { routers: dockerRouters, services: dockerServices, middlewares: [] },
    ])

    expect(result.routers).toHaveLength(2)
    expect(result.services).toHaveLength(2)
    expect(result.routers.map((r) => r.name).sort()).toEqual(['api', 'myapp'])
  })

  it('returns empty config when no sources provided', () => {
    const result = mergeConfigs([])
    expect(result.routers).toHaveLength(0)
    expect(result.services).toHaveLength(0)
    expect(result.middlewares).toHaveLength(0)
  })
})
