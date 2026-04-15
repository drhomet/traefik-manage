import { getTraefikContainers } from '@traefik-manage/docker'

const MAIN_APP_URL = process.env.MAIN_APP_URL ?? 'http://localhost:3001'
const DAEMON_API_KEY = process.env.DAEMON_API_KEY ?? ''
const DOCKER_SOCKET_PATH = process.env.DOCKER_SOCKET_PATH ?? '/var/run/docker.sock'
const POLL_INTERVAL = Number(process.env.POLL_INTERVAL ?? '5000') // ms

if (!DAEMON_API_KEY) {
  console.error('DAEMON_API_KEY is required. Register a daemon host in the web app to get one.')
  process.exit(1)
}

console.log(`[daemon] Starting traefik-manage daemon agent`)
console.log(`[daemon] Main app: ${MAIN_APP_URL}`)
console.log(`[daemon] Docker socket: ${DOCKER_SOCKET_PATH}`)
console.log(`[daemon] Poll interval: ${POLL_INTERVAL}ms`)

async function reportOnce() {
  try {
    const containers = await getTraefikContainers(DOCKER_SOCKET_PATH)

    const res = await fetch(`${MAIN_APP_URL}/api/rpc/daemon/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        json: {
          apiKey: DAEMON_API_KEY,
          containers,
        },
      }),
    })

    if (!res.ok) {
      console.error(`[daemon] Report failed: HTTP ${res.status}`)
      return
    }

    const raw = await res.json() as any
    const data = raw.json ?? raw
    if (data.success) {
      console.log(`[daemon] Reported ${containers.length} container(s)`)
    } else {
      console.error(`[daemon] Report rejected: ${data.error}`)
    }
  } catch (err) {
    console.error(`[daemon] Error:`, err instanceof Error ? err.message : err)
  }
}

// Initial report
await reportOnce()

// Poll loop
setInterval(reportOnce, POLL_INTERVAL)
