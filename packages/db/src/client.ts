import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const connectionString = process.env.DATABASE_URI_V2 || 'postgres://postgres:postgres@localhost:5433/quiz-hustlers-v2'

const client = postgres(connectionString)
export const db = drizzle(client, { schema })
