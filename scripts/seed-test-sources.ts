/**
 * Seeds connection settings + daemon host for testing.
 * Run after the main seed: `bun run scripts/seed-test-sources.ts`
 *
 * Sets up:
 * 1. Connection settings with file provider pointing to ./test-config/
 * 2. A daemon host (prints the API key for docker-compose.test.yml)
 */
import { db } from '../packages/db/src/client'
import { connectionSettings, daemonHost } from '../packages/db/src/schema/connection'
import { eq } from '../packages/db/src/index'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

async function seedTestSources() {
  // Find the first org (Acme University — the admin's org)
  const orgs = await db.query.space.findMany({ limit: 1 })
  if (orgs.length === 0) {
    console.error('No organizations found. Run `bun run scripts/seed.ts` first.')
    process.exit(1)
  }

  const orgId = orgs[0].id
  const orgName = orgs[0].name
  const configDir = resolve(__dirname, '..', 'test-config')

  console.log(`\nOrganization: ${orgName} (${orgId})`)
  console.log(`Config directory: ${configDir}\n`)

  // 1. Upsert connection settings
  const existing = await db.query.connectionSettings.findFirst({
    where: (fields, ops) => ops.eq(fields.organizationId, orgId),
  })

  if (existing) {
    await db
      .update(connectionSettings)
      .set({ configDirPath: configDir })
      .where(eq(connectionSettings.organizationId, orgId))
    console.log('✓ Updated connection settings (configDirPath)')
  } else {
    await db.insert(connectionSettings).values({
      organizationId: orgId,
      configDirPath: configDir,
    })
    console.log('✓ Created connection settings (configDirPath)')
  }

  // 2. Create daemon host (or reuse existing)
  const existingDaemon = await db.query.daemonHost.findFirst({
    where: (fields, ops) => ops.eq(fields.organizationId, orgId),
  })

  let apiKey: string
  if (existingDaemon) {
    apiKey = existingDaemon.apiKey
    console.log('✓ Daemon host already exists, reusing')
  } else {
    const [daemon] = await db.insert(daemonHost).values({
      organizationId: orgId,
      name: 'test-docker-host',
      hostUrl: 'http://localhost',
    }).returning()
    apiKey = daemon.apiKey
    console.log('✓ Created daemon host: test-docker-host')
  }

  console.log('\n┌──────────────────────────────────────────────────────┐')
  console.log('│              Test Sources Seeded                     │')
  console.log('├──────────────────────────────────────────────────────┤')
  console.log(`│  Org:          ${orgName.padEnd(38)}│`)
  console.log(`│  Config dir:   ./test-config/                        │`)
  console.log(`│  Daemon name:  test-docker-host                      │`)
  console.log(`│  Daemon key:   ${apiKey.padEnd(38)}│`)
  console.log('├──────────────────────────────────────────────────────┤')
  console.log('│  Next steps:                                         │')
  console.log('│  1. Copy the daemon key above                        │')
  console.log('│  2. Run: DAEMON_API_KEY=<key> docker compose \\       │')
  console.log('│         -f docker-compose.test.yml up                 │')
  console.log('│  3. Open http://localhost:3001 and check dashboard    │')
  console.log('└──────────────────────────────────────────────────────┘')
}

seedTestSources()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Failed:', err)
    process.exit(1)
  })
