# traefik-manage

A unified web dashboard for viewing and managing Traefik dynamic configuration across multiple sources. Built with TanStack Start, Better Auth, and oRPC on top of a monorepo template.

## What it does

- **View all Traefik routers, services, and middlewares** in one place — from YAML files, Docker labels, and the Traefik API
- **Multi-host support** — see configuration from your local machine AND remote hosts via a daemon agent
- **Clickable URLs** — routers show the parsed hostname as a clickable link, plus the backend IP:port (useful when DNS is down)
- **CRUD for YAML configs** — add/edit/delete routers directly from the UI, written to YAML files that Traefik watches (partially working — see Known Issues)
- **Organization-based** — each org represents an environment (e.g. "Production", "Home Lab")

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | TanStack Start (React 19, Vite, Nitro SSR) |
| **Auth** | Better Auth (email/password, sessions, organizations) |
| **Database** | SQLite + Drizzle ORM (`better-sqlite3` for Node/Nitro) |
| **API** | oRPC (type-safe RPC) |
| **UI** | shadcn/ui + Tailwind CSS v4 |
| **Monorepo** | Bun workspaces + Turborepo |

## Project Structure

```
├── apps/
│   ├── web/              # TanStack Start app (dashboard UI)
│   └── daemon/           # Bun agent for remote Docker hosts
├── packages/
│   ├── api/              # oRPC router (auth, connection, traefik CRUD)
│   ├── db/               # Drizzle ORM + SQLite schema
│   ├── traefik/          # YAML file parser, Traefik API client, YAML editor
│   ├── docker/           # Docker socket client + label parser
│   └── auth/             # Better Auth with org plugin
├── test-config/          # Test YAML configs + production examples
├── scripts/              # Seed scripts
└── docker-compose.test.yml  # Test environment with labeled containers
```

## Data Sources

| Source | How it works | `source` field | `hostType` field |
|--------|-------------|----------------|-----------------|
| **YAML files** | Reads `.yml` files from a configured (or default `./config`) directory | `file` | `host` |
| **Traefik API** | Fetches from `http://traefik:8080/api/http/*` | `docker` | `host` |
| **Local Docker** | Reads labels from Docker socket at `/var/run/docker.sock` | `docker` | `host` |
| **Daemon** | Remote Bun agent POSTs container labels to main app | `docker` | `daemon` |

## Running locally

```bash
bun install
bun run dev              # starts web app on :3001
```

### Testing with Docker containers

```bash
docker compose -f docker-compose.test.yml up -d
bun run scripts/seed-test-sources.ts   # seeds connection settings + daemon host
```

### Daemon agent

The daemon runs on remote hosts and reports Docker container labels back to the main app:

```bash
MAIN_APP_URL=http://your-app:3001
DAEMON_API_KEY=<from registering a daemon host in the UI>
DOCKER_SOCKET_PATH=/var/run/docker.sock
POLL_INTERVAL=10000
```

## Tests

```bash
bunx vitest run --exclude "packages/traefik/dist/**" --exclude "packages/docker/dist/**"
```

24 tests across 6 test files covering: Docker label parsing, Traefik API client, YAML file parsing, config merging, and YAML editor CRUD with comment preservation.

---

## Known Issues & Drawbacks

### YAML CRUD — not fully working

The Add/Edit/Delete Router modal UI is implemented but **has end-to-end issues**:

1. **Add Router from UI produces errors or does not take effect** — The oRPC mutation, YAML editor, and file writing all work individually (tested), but the full flow from modal → API → file write → Traefik picking up the change → table refresh has issues. The YAML editor generates correct block-style output (verified), but something in the chain breaks in production use.

2. **Router name validation** — A basic `spaces → dashes` sanitizer exists but needs more thorough validation (no special chars, no duplicates across files, etc.).

3. **No Traefik file watcher integration** — After editing a YAML file, Traefik picks up changes only if `watch: true` is set in its static config for the file provider. Our app doesn't verify or configure this.

4. **Delete orphan detection is file-scoped** — The orphan service check only looks within the same file. If another file references the same service name, we'd incorrectly delete it.

5. **Comment preservation on rename** — Works for in-place edits (same key name). Renaming a router loses the YAML comment attached to the old key.

### Host switcher — not built

The dashboard shows all data from all hosts mixed together. A host switcher component (checkboxes for "This Host" + each daemon) was planned but not implemented. The `hostType` field (`host` | `daemon`) is on all types and ready to filter on.

### Other TODOs

- **Issue #13: Dockerfiles** — Production Docker images for the web app and daemon are not built yet.
- **Edit/delete for services and middlewares** — Only routers have CRUD UI. Services and middlewares are read-only.
- **No optimistic updates** — After add/edit/delete, the table refetches from the server.
- **Daemon health monitoring** — `lastSeenAt` is tracked but there's no alerting when a daemon goes offline.
- **`bun-types` in daemon build** — The daemon `tsc` build fails due to a `bun-types` resolution issue. The daemon runs fine with `bun run` directly.
