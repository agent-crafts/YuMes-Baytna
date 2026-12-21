// Used together in a single D1 batch.
export const INSERT_ROLE_AUDIT = `
      INSERT INTO app_role_audit
        (id, actor_user_id, target_user_id, previous_role, new_role, created_at)
      SELECT ?, actor.id, target.id, target.app_role, ?, ?
      FROM "user" AS actor JOIN "user" AS target ON target.id = ?
      WHERE actor.id = ? AND actor.app_role = 'admin' AND actor.is_active = 1
        AND actor.id <> target.id AND target.app_role <> ?
    `;

export const UPDATE_APP_ROLE = `
      UPDATE "user" SET app_role = ?, updated_at = ?
      WHERE id = ? AND EXISTS (SELECT 1 FROM app_role_audit WHERE id = ?)
    `;
