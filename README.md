# TanStack Start + Better Auth Monorepo Template

A production-ready monorepo template for building multi-tenant SaaS applications with **TanStack Start**, **Better Auth**, **Drizzle ORM**, and **oRPC**.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | TanStack Start (React 19, Vite, Nitro SSR) |
| **Routing** | TanStack Router (file-based, SSR) |
| **Data Fetching** | TanStack Query + oRPC |
| **Authentication** | Better Auth (email/password, sessions, organizations) |
| **Database** | PostgreSQL + Drizzle ORM |
| **UI** | shadcn/ui + Tailwind CSS v4 |
| **Monorepo** | Bun workspaces + Turborepo |
| **Forms** | TanStack Form + Zod validation |
| **Tables** | TanStack Table with sorting, pagination, search |

## Project Structure

```
.
├── apps/
│   └── web/                    # TanStack Start application
│       └── src/
│           ├── routes/         # File-based routing
│           ├── components/     # UI components (shadcn/ui)
│           ├── hooks/          # Custom React hooks
│           ├── lib/            # Utilities (auth, orpc client)
│           └── middleware/     # Server-side auth middleware
├── packages/
│   ├── auth/                   # Better Auth config (server + client)
│   ├── api/                    # oRPC router & procedures
│   └── db/                     # Drizzle schema, client & migrations
├── scripts/                    # Seed scripts
├── docker-compose.yml          # PostgreSQL (pgvector)
└── turbo.json                  # Turborepo config
```

## Features

- **Full-stack type safety** -- Types flow from database schema through API to client
- **Authentication** -- Email/password sign-up/sign-in with session management
- **Multi-tenancy (Spaces)** -- Organization/workspace support via Better Auth's organization plugin
- **RBAC** -- Role-based access control with three roles (member, admin, owner) and granular permissions
- **Protected routes** -- Server-side middleware guards dashboard routes
- **oRPC API layer** -- Type-safe RPC with public, protected, and org-scoped procedures
- **Dark/light theme** -- Persisted theme toggle
- **Data tables** -- Sortable, searchable, paginated tables
- **Onboarding flow** -- Guided space creation for new users
- **Database seeding** -- Script to populate demo data

## RBAC Permissions

| Action | Member | Admin | Owner |
|--------|--------|-------|-------|
| View organization | yes | yes | yes |
| Update organization | -- | yes | yes |
| Delete organization | -- | -- | yes |
| View members | yes | yes | yes |
| Invite members | -- | yes | yes |
| Update member roles | -- | yes | yes |
| Remove members | -- | yes | yes |

## Getting Started

### Prerequisites

- [Bun](https://bun.sh) (package manager & runtime)
- [Docker](https://www.docker.com/) (for PostgreSQL)

### 1. Clone & install

```bash
git clone <repo-url>
cd tanstackstart-betterauth-monorepo-template
bun install
```

### 2. Start the database

```bash
docker compose up -d postgres-v2
```

This starts a PostgreSQL 16 instance with pgvector on port **5433**.

### 3. Configure environment variables

```bash
cp .env.example .env
```

Update `DATABASE_URI` in `.env`:

```
DATABASE_URI=postgres://postgres:postgres@localhost:5433/quiz-hustlers-v2
```

### 4. Push the schema & seed

```bash
cd packages/db
bun run db:push        # Apply schema to database
cd ../..
bun run seed           # Seed demo data (optional)
```

### 5. Run the dev server

```bash
bun run dev            # Starts all apps via Turborepo
# or
bun run dev:web        # Start only the web app
```

The app will be available at **http://localhost:3000**.

## Key Commands

| Command | Description |
|---------|-------------|
| `bun run dev` | Start all apps in development mode |
| `bun run dev:web` | Start only the web app |
| `bun run build` | Build all packages |
| `bun run lint` | Lint all packages |
| `bun run seed` | Seed the database |
| `bun run seed:clean` | Clean and re-seed the database |

### Database Commands (run from `packages/db`)

| Command | Description |
|---------|-------------|
| `bun run db:generate` | Generate Drizzle migrations |
| `bun run db:push` | Push schema to database |
| `bun run db:studio` | Open Drizzle Studio (visual DB editor) |
| `bun run db:generate-auth` | Regenerate Better Auth schema |

## Architecture

```
Client (React 19)
  -> TanStack Router (file-based routes, SSR)
    -> TanStack Query (cache & mutations)
      -> oRPC Client
        -> Nitro Server (SSR)
          -> oRPC Middleware (auth, org context)
            -> Better Auth API
              -> Drizzle ORM -> PostgreSQL
```

### API Middleware Chain

1. **Base** -- Extracts request headers
2. **Public** -- Optionally resolves the authenticated user
3. **Protected** -- Requires a valid session (returns 401 otherwise)
4. **Org-scoped** -- Requires authentication + active organization membership with permission checks

## License

MIT
