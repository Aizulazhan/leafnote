import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core'

export const notes = sqliteTable('notes', {
  id: text().primaryKey(),
  notebook: text().notNull(),
  title: text().notNull(),
  content: text().notNull(),
  category: text().notNull(),
  pinned: integer().notNull(),
  createdAt: integer().notNull(),
  updatedAt: integer().notNull()
}, table => [index('by_notebook').on(table.notebook)])
