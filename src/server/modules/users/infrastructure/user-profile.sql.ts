export const SELECT_USER_PROFILE = `
  SELECT display_name AS displayName, phone
  FROM "user"
  WHERE id = ?
`;

export const UPDATE_USER_PROFILE = `
  UPDATE "user"
  SET display_name = ?, phone = ?, updated_at = ?
  WHERE id = ?
`;
