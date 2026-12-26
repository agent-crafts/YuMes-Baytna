import type { UserPage, Summary } from '../../../../shared/contracts/users';
import { asc, eq, and, or, sql, count } from 'drizzle-orm';
import { resolvePagination, type Pagination } from '../../../../shared/pagination';
import type { AppRole } from '../../../../shared/app-role';
import type { D1Database } from '@cloudflare/workers-types';
import { drizzle } from 'drizzle-orm/d1';
import { user } from '../../../core/db/auth.schema';
import { INSERT_ROLE_AUDIT, UPDATE_APP_ROLE } from './app-role.sql';
import { INSERT_STATUS_AUDIT, UPDATE_USER_STATUS } from './user-status.sql';

import type { UserFilters } from '../application/user-queries.service';

const userDisplayName = sql<string>`coalesce(nullif(trim(${user.displayName}), ''), ${user.name})`;

function userFilterConditions(filters: UserFilters) {
  return and(
    filters.search ? or(
      sql`instr(lower(${userDisplayName}), lower(${filters.search})) > 0`,
      sql`instr(lower(${user.name}), lower(${filters.search})) > 0`,
      sql`instr(lower(${user.email}), lower(${filters.search})) > 0`,
    ) : undefined,
    filters.role ? eq(user.appRole, filters.role) : undefined,
    filters.active !== undefined ? eq(user.isActive, filters.active) : undefined,
  );
}

export async function listAppUsers(database: D1Database, request: Pagination, filters: UserFilters = {}): Promise<Omit<UserPage, 'summary'>> {
  const db = drizzle(database);
  const conditions = userFilterConditions(filters);
  const [countRow] = await db.select({ total: count() }).from(user).where(conditions);
  const { offset, ...pagination } = resolvePagination(request, countRow.total);
  const users = await db.select({
    id: user.id, name: userDisplayName, email: user.email, image: user.image, appRole: user.appRole, isActive: user.isActive,
  }).from(user).where(conditions).orderBy(asc(user.id)).limit(pagination.pageSize).offset(offset);
  return { users, pagination };
}

export async function findAppUser(database: D1Database, id: string) {
  const [record] = await drizzle(database).select({ id: user.id, appRole: user.appRole, isActive: user.isActive })
    .from(user).where(eq(user.id, id)).limit(1);
  return record;
}

export async function changeAppRole(database: D1Database, actorId: string, targetId: string, role: AppRole) {
  const auditId = crypto.randomUUID();
  const now = Date.now();
  // D1 batch runs transactionally. Recheck the actor's role in the write itself.
  const results = await database.batch([
    database.prepare(INSERT_ROLE_AUDIT).bind(auditId, role, now, targetId, actorId, role),
    database.prepare(UPDATE_APP_ROLE).bind(role, now, targetId, auditId),
  ]);
  return results[1].meta.changes === 1;
}

export async function getUserSummary(database: D1Database): Promise<Summary> {
  const row = await database.prepare(`
    SELECT count(*) AS total,
      count(CASE WHEN is_active = 1 THEN 1 END) AS active,
      count(CASE WHEN app_role = 'admin' THEN 1 END) AS admins
    FROM "user"
  `).first<{ total: number; active: number; admins: number }>();
  return row ?? { total: 0, active: 0, admins: 0 };
}

export async function changeUserStatus(database: D1Database, actorId: string, targetId: string, isActive: boolean) {
  const auditId = crypto.randomUUID();
  const now = Date.now();
  const value = isActive ? 1 : 0;
  const results = await database.batch([
    database.prepare(INSERT_STATUS_AUDIT).bind(auditId, value, now, targetId, actorId, value),
    // The database trigger revokes sessions on deactivation in this transaction.
    database.prepare(UPDATE_USER_STATUS).bind(value, now, targetId, auditId),
  ]);
  return results[1].meta.changes === 1;
}

