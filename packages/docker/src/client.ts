import type { Container, TraefikContainer } from './types'
import { parseTraefikLabels } from './labels'
import { dockerFetch } from './http'

const DEFAULT_SOCKET = '/var/run/docker.sock'

export async function getContainers(socketPath = DEFAULT_SOCKET): Promise<Container[]> {
  return dockerFetch<Container[]>(socketPath, '/containers/json')
}

export async function getTraefikContainers(socketPath = DEFAULT_SOCKET): Promise<TraefikContainer[]> {
  const containers = await getContainers(socketPath)

  return containers
    .filter((c) => c.Labels['traefik.enable'] === 'true')
    .map((c) => ({
      id: c.Id,
      name: c.Names[0]?.replace(/^\//, '') ?? c.Id,
      image: c.Image,
      state: c.State,
      config: parseTraefikLabels(c.Labels),
    }))
}
