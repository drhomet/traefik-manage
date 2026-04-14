import * as schema from './schema'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from 'dotenv'

// Load .env from monorepo root (packages/db/../../.env)
const __dirname = dirname(fileURLToPath(import.meta.url))
config({ path: resolve(__dirname, '..', '..', '..', '.env') })

const dbPath = process.env.DATABASE_PATH || resolve(__dirname, '..', '..', '..', 'data.db')

// Detect runtime: Bun has globalThis.Bun, Node doesn't
const isBun = typeof (globalThis as any).Bun !== 'undefined'

let db: any

if (isBun) {
  const { drizzle } = await import('drizzle-orm/bun-sqlite')
  db = drizzle(dbPath, { schema })
} else {
  const { drizzle } = await import('drizzle-orm/better-sqlite3')
  const Database = (await import('better-sqlite3')).default
  const sqlite = new Database(dbPath)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')
  db = drizzle(sqlite, { schema })
}

export { db }
