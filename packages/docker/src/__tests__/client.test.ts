import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getContainers, getTraefikContainers } from '../client'

// Mock the HTTP request to Docker socket (system boundary)
const mockFetch = vi.fn()

vi.mock('../http', () => ({
  dockerFetch: (...args: unknown[]) => mockFetch(...args),
}))

describe('getContainers', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it('returns list of containers from Docker API', async () => {
    mockFetch.mockResolvedValue([
      {
        Id: 'abc123',
        Names: ['/myapp'],
        Image: 'myapp:latest',
        State: 'running',
        Status: 'Up 2 hours',
        Labels: { 'traefik.enable': 'true' },
      },
      {
        Id: 'def456',
        Names: ['/postgres'],
        Image: 'postgres:16',
        State: 'running',
        Status: 'Up 3 hours',
        Labels: {},
      },
    ])

    const containers = await getContainers('/var/run/docker.sock')

    expect(containers).toHaveLength(2)
    expect(containers[0].Id).toBe('abc123')
    expect(containers[1].Image).toBe('postgres:16')
    expect(mockFetch).toHaveBeenCalledWith(
      '/var/run/docker.sock',
      '/containers/json',
    )
  })
})

describe('getTraefikContainers', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  it('returns only traefik-enabled containers with parsed config', async () => {
    mockFetch.mockResolvedValue([
      {
        Id: 'abc123',
        Names: ['/myapp'],
        Image: 'myapp:latest',
        State: 'running',
        Status: 'Up 2 hours',
        Labels: {
          'traefik.enable': 'true',
          'traefik.http.routers.myapp.rule': 'Host(`myapp.example.com`)',
          'traefik.http.routers.myapp.entrypoints': 'websecure',
          'traefik.http.services.myapp.loadbalancer.server.port': '8080',
        },
      },
      {
        Id: 'def456',
        Names: ['/postgres'],
        Image: 'postgres:16',
        State: 'running',
        Status: 'Up 3 hours',
        Labels: {},
      },
    ])

    const containers = await getTraefikContainers('/var/run/docker.sock')

    expect(containers).toHaveLength(1)
    expect(containers[0].name).toBe('myapp')
    expect(containers[0].config.routers).toHaveLength(1)
    expect(containers[0].config.routers[0].rule).toBe('Host(`myapp.example.com`)')
  })
})
