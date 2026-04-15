import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {
  addRouterAndService,
  updateRouter,
  deleteRouter,
  updateServiceUrl,
  listConfigFiles,
} from '../editor'

// We copy production files to a temp dir for each test so we never mutate originals.
const FIXTURES_DIR = path.resolve(__dirname, '../../../../test-config/production')

let tmpDir: string

beforeEach(async () => {
  tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'traefik-editor-'))
  // Copy all fixture YAML files
  for (const file of await fs.readdir(FIXTURES_DIR)) {
    await fs.copyFile(path.join(FIXTURES_DIR, file), path.join(tmpDir, file))
  }
})

afterEach(async () => {
  await fs.rm(tmpDir, { recursive: true, force: true })
})

describe('listConfigFiles', () => {
  it('lists YAML files in directory', async () => {
    const files = await listConfigFiles(tmpDir)
    expect(files).toContain('arcane.yml')
    expect(files).toContain('jelly.yml')
    expect(files).toContain('media.yml')
  })
})

describe('addRouterAndService', () => {
  it('adds a router + service to an existing file', async () => {
    const filePath = path.join(tmpDir, 'arcane.yml')
    const before = await fs.readFile(filePath, 'utf-8')

    await addRouterAndService(filePath, {
      router: {
        name: 'arcane-staging',
        rule: 'Host(`staging.arcane.homet`)',
        entryPoints: ['http'],
        service: 'arcane-staging',
      },
      service: {
        name: 'arcane-staging',
        url: 'http://192.168.0.200:3552',
      },
    })

    const after = await fs.readFile(filePath, 'utf-8')

    // New entries exist
    expect(after).toContain('arcane-staging')
    expect(after).toContain('http://192.168.0.200:3552')
    expect(after).toContain('Host(`staging.arcane.homet`)')

    // Original content and COMMENTS preserved
    expect(after).toContain('# External Jellyfin via Cloudflare')
    expect(after).toContain('arcane-internal')
    expect(after).toContain('arcane-external')
    expect(after).toContain('certResolver: cloudflare')
  })

  it('rejects duplicate router names', async () => {
    const filePath = path.join(tmpDir, 'arcane.yml')
    await expect(
      addRouterAndService(filePath, {
        router: {
          name: 'arcane-internal', // already exists
          rule: 'Host(`dup.homet`)',
          entryPoints: ['http'],
          service: 'dup-svc',
        },
        service: { name: 'dup-svc', url: 'http://1.2.3.4:80' },
      }),
    ).rejects.toThrow('already exists')
  })

  it('adds router with TLS and middlewares', async () => {
    const filePath = path.join(tmpDir, 'media.yml')

    await addRouterAndService(filePath, {
      router: {
        name: 'newapp-external',
        rule: 'Host(`newapp.remni.xyz`)',
        entryPoints: ['https'],
        service: 'newapp-service',
        middlewares: ['redirect-to-https', 'authelia-auth'],
        tls: { certResolver: 'cloudflare' },
      },
      service: {
        name: 'newapp-service',
        url: 'http://192.168.0.223:9999',
      },
    })

    const after = await fs.readFile(filePath, 'utf-8')
    expect(after).toContain('newapp-external')
    expect(after).toContain('newapp-service')
    expect(after).toContain('http://192.168.0.223:9999')
    expect(after).toContain('certResolver: cloudflare')

    // media.yml comments still there
    expect(after).toContain('# MIDDLEWARES')
    expect(after).toContain('# Replace with Radarr host/port')
    expect(after).toContain('# ─────────────────────────────────────────────')
  })
})

describe('updateRouter', () => {
  it('updates a router rule and preserves comments', async () => {
    const filePath = path.join(tmpDir, 'jelly.yml')

    await updateRouter(filePath, 'jelly-internal', {
      name: 'jelly-internal',
      rule: 'Host(`jellyfin.homet`)', // changed from jelly.homet
      entryPoints: ['http'],
      service: 'jellyfin-service',
    })

    const after = await fs.readFile(filePath, 'utf-8')
    expect(after).toContain('Host(`jellyfin.homet`)')
    expect(after).not.toContain('Host(`jelly.homet`)')

    // Comments preserved
    expect(after).toContain('# Internal Jellyfin')
    expect(after).toContain('# External Jellyfin via Cloudflare')
  })

  it('updates router and service URL together', async () => {
    const filePath = path.join(tmpDir, 'arcane.yml')

    await updateRouter(
      filePath,
      'arcane-internal',
      {
        name: 'arcane-internal',
        rule: 'Host(`arcane.homet`)',
        entryPoints: ['http'],
        service: 'arcane-internal',
      },
      'http://192.168.0.50:4000', // new backend URL
    )

    const after = await fs.readFile(filePath, 'utf-8')
    expect(after).toContain('http://192.168.0.50:4000')
    expect(after).not.toContain('http://192.168.0.123:3552')
  })
})

describe('deleteRouter', () => {
  it('deletes a router and its orphaned service', async () => {
    const filePath = path.join(tmpDir, 'arcane.yml')

    // Delete arcane-external — arcane-internal still references arcane-internal service
    await deleteRouter(filePath, 'arcane-external', true)

    const after = await fs.readFile(filePath, 'utf-8')
    expect(after).not.toContain('arcane-external')
    // Service should still exist (arcane-internal router still uses it)
    expect(after).toContain('arcane-internal')
    expect(after).toContain('http://192.168.0.123:3552')
  })

  it('deletes both router and orphaned service when no other router uses it', async () => {
    const filePath = path.join(tmpDir, 'jelly.yml')

    // jellysub-internal is the only router using jellysub-internal service
    await deleteRouter(filePath, 'jellysub-internal', true)

    const after = await fs.readFile(filePath, 'utf-8')
    expect(after).not.toContain('jellysub-internal')
    expect(after).not.toContain('http://192.168.0.123:8001')

    // jellyfin stuff still there
    expect(after).toContain('jelly-internal')
    expect(after).toContain('jellyfin-service')
  })
})

describe('updateServiceUrl', () => {
  it('updates a service backend URL', async () => {
    const filePath = path.join(tmpDir, 'media.yml')

    await updateServiceUrl(filePath, 'radarr-service', 'http://10.0.0.5:7878')

    const after = await fs.readFile(filePath, 'utf-8')
    expect(after).toContain('http://10.0.0.5:7878')
    expect(after).not.toContain('http://192.168.0.223:7878')

    // Other services untouched
    expect(after).toContain('http://192.168.0.223:8989') // sonarr
    // Comments preserved
    expect(after).toContain('# MIDDLEWARES')
  })
})
