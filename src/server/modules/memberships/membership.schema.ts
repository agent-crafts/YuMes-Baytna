import { sqliteTable, text, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { user } from '../../core/db/auth.schema';
import { family } from '../families/family.schema';

export const familyMember = sqliteTable('family_member', {
  id: text('id').primaryKey(),
  familyId: text('family_id').notNull().references(() => family.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => user.id, { onDelete: 'cascade' }),
  role: text('role', { enum: ['responsible', 'member'] }).notNull(),
}, (table) => [
  uniqueIndex('family_member_family_user_idx').on(table.familyId, table.userId),
  index('family_member_user_idx').on(table.userId),
]);
