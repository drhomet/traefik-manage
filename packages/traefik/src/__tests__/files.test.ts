import { describe, it, expect } from 'vitest'
import { readDynamicConfigs } from '../files'
import path from 'node:path'

const FIXTURES_DIR = path.join(import.meta.dirname, 'fixtures')

describe('readDynamicConfigs', () => {
  it('reads and parses all YAML files from a directory', async () => {
    const configs = await readDynamicConfigs(FIXTURES_DIR)

    expect(configs.length).toBeGreaterThanOrEqual(2)

    const myappConfig = configs.find((c) => c.filePath.endsWith('myapp.yml'))
    expect(myappConfig).toBeDefined()
    expect(myappConfig!.routers).toHaveLength(1)
    expect(myappConfig!.routers[0]).toMatchObject({
      name: 'myapp',
      rule: 'Host(`myapp.example.com`)',
      entryPoints: ['websecure'],
      service: 'myapp',
      middlewares: ['auth-headers'],
      tls: true,
      certResolver: 'letsencrypt',
      source: 'file',
    })

    expect(myappConfig!.services).toHaveLength(1)
    expect(myappConfig!.services[0]).toMatchObject({
      name: 'myapp',
      loadBalancerUrls: ['http://myapp:3000'],
      source: 'file',
    })

    expect(myappConfig!.middlewares).toHaveLength(1)
    expect(myappConfig!.middlewares[0]).toMatchObject({
      name: 'auth-headers',
      type: 'headers',
      source: 'file',
    })
  })

  it('reads a second YAML file with no middlewares', async () => {
    const configs = await readDynamicConfigs(FIXTURES_DIR)

    const blogConfig = configs.find((c) => c.filePath.endsWith('another.yml'))
    expect(blogConfig).toBeDefined()
    expect(blogConfig!.routers).toHaveLength(1)
    expect(blogConfig!.routers[0].name).toBe('blog')
    expect(blogConfig!.services).toHaveLength(1)
    expect(blogConfig!.middlewares).toHaveLength(0)
  })

  it('returns empty array for non-existent directory', async () => {
    const configs = await readDynamicConfigs('/tmp/nonexistent-dir-12345')
    expect(configs).toEqual([])
  })
})
