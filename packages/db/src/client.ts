import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {}

const connectionString =
  env.DATABASE_URI_V2 ||
  env.DATABASE_URI ||
  'postgres://postgres:postgres@localhost:5433/quiz-hustlers-v2'

const client = postgres(connectionString)
export const db = drizzle(client, { schema })
