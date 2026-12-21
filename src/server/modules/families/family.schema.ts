import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const family = sqliteTable('family', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
});

