export const UPDATE_APP_ROLE = `
  UPDATE "user" SET app_role = ?, updated_at = ?
  WHERE id = ? AND app_role <> ? AND id <> ?
    AND EXISTS (
      SELECT 1 FROM "user" AS actor
      WHERE actor.id = ? AND actor.app_role = 'admin' AND actor.is_active = 1
    )
`;
