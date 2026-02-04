import dotenv from 'dotenv'
import { defineConfig } from 'drizzle-kit'

dotenv.config({ path: '../../.env' })

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/schema/*',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URI_V2 || 'postgres://postgres:postgres@localhost:5433/quiz-hustlers-v2',
  },
})
