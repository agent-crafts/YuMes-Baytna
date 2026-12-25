import type { D1Database } from '@cloudflare/workers-types';

export async function listRoleAudit(database: D1Database) {
  const result = await database.prepare(`
    SELECT id, actor_user_id AS actorUserId, target_user_id AS targetUserId,
      previous_role AS previousRole, new_role AS newRole, created_at AS createdAt
    FROM app_role_audit ORDER BY created_at DESC, id DESC LIMIT 100
  `).all();
  return result.results;
}

export async function listStatusAudit(database: D1Database) {
  const result = await database.prepare(`
    SELECT id, actor_user_id AS actorUserId, target_user_id AS targetUserId,
      is_active AS isActive, created_at AS createdAt
    FROM user_status_audit ORDER BY created_at DESC, id DESC LIMIT 100
  `).all();
  return result.results;
}
