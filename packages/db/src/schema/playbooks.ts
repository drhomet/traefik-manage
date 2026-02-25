import { pgTable, text, boolean, timestamp, uuid, index } from 'drizzle-orm/pg-core'
import { space, user } from './auth'

export const playbooks = pgTable('playbooks', {
  id: uuid('id').defaultRandom().primaryKey(),
  organizationId: uuid('organization_id')
    .notNull()
    .references(() => space.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description'),
  createdBy: uuid('created_by')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  isArchived: boolean('is_archived').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => [
  index('playbooks_organization_idx').on(table.organizationId),
  index('playbooks_organization_archived_idx').on(table.organizationId, table.isArchived),
  index('playbooks_creator_idx').on(table.createdBy),
])
