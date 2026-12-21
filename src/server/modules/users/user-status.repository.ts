import type { Env } from '../../env';
import { INSERT_STATUS_AUDIT, UPDATE_USER_STATUS } from './user-status.sql';

export async function changeUserStatus(env: Env, actorId: string, targetId: string, isActive: boolean) {
  const auditId = crypto.randomUUID();
  const now = Date.now();
  const value = isActive ? 1 : 0;
  const results = await env.DB.batch([
    env.DB.prepare(INSERT_STATUS_AUDIT).bind(auditId, value, now, targetId, actorId, value),
    // The database trigger revokes sessions on deactivation in this transaction.
    env.DB.prepare(UPDATE_USER_STATUS).bind(value, now, targetId, auditId),
  ]);
  return results[1].meta.changes === 1;
}

export async function listStatusAudit(env: Env) {
  const result = await env.DB.prepare(`
    SELECT id, actor_user_id AS actorUserId, target_user_id AS targetUserId,
      is_active AS isActive, created_at AS createdAt
    FROM user_status_audit ORDER BY created_at DESC, id DESC LIMIT 100
  `).all();
  return result.results;
}
