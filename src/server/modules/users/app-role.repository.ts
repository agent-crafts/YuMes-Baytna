import { asc, eq, and, or, sql, count } from 'drizzle-orm';
import { resolvePagination, type Pagination } from '../../../shared/pagination';
import type { AppRole } from '../../../shared/app-role';
import type { Env } from '../../env';
import { createDb } from '../../core/db/client';
import { user } from '../../core/db/auth.schema';
import { INSERT_ROLE_AUDIT, UPDATE_APP_ROLE } from './app-role.sql';

export type UserFilters = { search?: string; role?: AppRole; active?: boolean };

function userFilterConditions(filters: UserFilters) {
  return and(
    filters.search ? or(
      sql`instr(lower(${user.name}), lower(${filters.search})) > 0`,
      sql`instr(lower(${user.email}), lower(${filters.search})) > 0`,
    ) : undefined,
    filters.role ? eq(user.appRole, filters.role) : undefined,
    filters.active !== undefined ? eq(user.isActive, filters.active) : undefined,
  );
}

export async function listAppUsers(env: Env, request: Pagination, filters: UserFilters = {}) {
  const db = createDb(env);
  const conditions = userFilterConditions(filters);
  const [countRow] = await db.select({ total: count() }).from(user).where(conditions);
  const { offset, ...pagination } = resolvePagination(request, countRow.total);
  const users = await db.select({
    id: user.id, name: user.name, email: user.email, image: user.image, appRole: user.appRole, isActive: user.isActive,
  }).from(user).where(conditions).orderBy(asc(user.id)).limit(pagination.pageSize).offset(offset);
  return { users, pagination };
}

export async function findAppUser(env: Env, id: string) {
  const [record] = await createDb(env).select({ id: user.id, appRole: user.appRole, isActive: user.isActive })
    .from(user).where(eq(user.id, id)).limit(1);
  return record;
}

export async function changeAppRole(env: Env, actorId: string, targetId: string, role: AppRole) {
  const auditId = crypto.randomUUID();
  const now = Date.now();
  // D1 batch runs transactionally. Recheck the actor's role in the write itself.
  const results = await env.DB.batch([
    env.DB.prepare(INSERT_ROLE_AUDIT).bind(auditId, role, now, targetId, actorId, role),
    env.DB.prepare(UPDATE_APP_ROLE).bind(role, now, targetId, auditId),
  ]);
  return results[1].meta.changes === 1;
}

export async function listRoleAudit(env: Env) {
  const result = await env.DB.prepare(`
    SELECT id, actor_user_id AS actorUserId, target_user_id AS targetUserId,
      previous_role AS previousRole, new_role AS newRole, created_at AS createdAt
    FROM app_role_audit ORDER BY created_at DESC, id DESC LIMIT 100
  `).all();
  return result.results;
}

export async function getUserSummary(env: Env) {
  const row = await env.DB.prepare(`
    SELECT count(*) AS total,
      count(CASE WHEN is_active = 1 THEN 1 END) AS active,
      count(CASE WHEN app_role = 'admin' THEN 1 END) AS admins
    FROM "user"
  `).first<{ total: number; active: number; admins: number }>();
  return row ?? { total: 0, active: 0, admins: 0 };
}
