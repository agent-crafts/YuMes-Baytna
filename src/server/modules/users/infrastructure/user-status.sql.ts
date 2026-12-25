export const INSERT_STATUS_AUDIT = `
  INSERT INTO user_status_audit (id, actor_user_id, target_user_id, is_active, created_at)
  SELECT ?, actor.id, target.id, ?, ?
  FROM "user" AS actor JOIN "user" AS target ON target.id = ?
  WHERE actor.id = ? AND actor.app_role = 'admin' AND actor.is_active = 1
    AND actor.id <> target.id AND target.is_active <> ?
`;

export const UPDATE_USER_STATUS = `
  UPDATE "user" SET is_active = ?, updated_at = ?
  WHERE id = ? AND EXISTS (SELECT 1 FROM user_status_audit WHERE id = ?)
`;
