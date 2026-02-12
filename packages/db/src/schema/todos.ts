import { pgTable, text, boolean, timestamp, uuid } from 'drizzle-orm/pg-core'
import { user } from './auth'

export const todos = pgTable('todos', {
  id: uuid('id').defaultRandom().primaryKey(),
  text: text('text').notNull(),
  isCompleted: boolean('is_completed').default(false).notNull(),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})
