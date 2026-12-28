export const UPDATE_USER_STATUS = `
  UPDATE "user" SET is_active = ?, updated_at = ?
  WHERE id = ? AND is_active <> ? AND id <> ?
    AND EXISTS (
      SELECT 1 FROM "user" AS actor
      WHERE actor.id = ? AND actor.app_role = 'admin' AND actor.is_active = 1
    )
`;
