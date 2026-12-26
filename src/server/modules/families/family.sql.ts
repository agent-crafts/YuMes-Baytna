// All mutations recheck authorization in the statement itself.
const parent = `EXISTS (
  SELECT 1 FROM family_member AS actor
  JOIN "user" AS u ON u.id = actor.user_id
  WHERE actor.family_id = ? AND actor.user_id = ? AND actor.role = 'responsible' AND u.is_active = 1
)`;

export const CREATE_FAMILY = `
  INSERT INTO family (id, name)
  SELECT ?, ? WHERE EXISTS (SELECT 1 FROM "user" WHERE id = ? AND is_active = 1)
`;
export const CREATE_PARENT = `
  INSERT INTO family_member (id, family_id, user_id, role)
  SELECT ?, id, ?, 'responsible' FROM family WHERE id = ?
`;
export const CREATE_REQUEST_CATEGORY = `
  INSERT OR IGNORE INTO request_category (id, family_id, name)
  SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM family WHERE id = ?)
`;
export const RENAME_FAMILY = `
  UPDATE family SET name = ? WHERE id = ? AND ${parent}
`;
export const FAMILY_EXISTS = `
  SELECT 1 FROM family WHERE id = ? LIMIT 1
`;
export const DELETE_FAMILY = `
  DELETE FROM family WHERE id = ? AND ${parent}
`;
export const ADD_MEMBER = `
  INSERT INTO family_member (id, family_id, user_id, role)
  SELECT ?, ?, u.id, 'member' FROM "user" AS u
  WHERE lower(u.email) = lower(?) AND u.is_active = 1 AND u.email_verified = 1
    AND ${parent}
    AND NOT EXISTS (SELECT 1 FROM family_member WHERE family_id = ? AND user_id = u.id)
`;

export const TRANSFER_NEW_MEMBER_RESPONSIBILITY = `
  UPDATE family_member
  SET role = CASE WHEN user_id = ? THEN 'member' ELSE 'responsible' END
  WHERE family_id = ?
    AND (
      (user_id = ? AND role = 'responsible')
      OR (id = ? AND role = 'member')
    )
    AND ${parent}
    AND EXISTS (
      SELECT 1 FROM family_member AS target
      JOIN "user" AS target_user ON target_user.id = target.user_id
      WHERE target.family_id = ? AND target.id = ?
        AND target.role = 'member' AND target_user.is_active = 1
    )
`;

export const TRANSFER_MEMBER_RESPONSIBILITY = `
  UPDATE family_member
  SET role = CASE WHEN user_id = ? THEN 'member' ELSE 'responsible' END
  WHERE family_id = ?
    AND (
      (user_id = ? AND role = 'responsible')
      OR (user_id = ? AND role = 'member')
    )
    AND ${parent}
    AND EXISTS (
      SELECT 1 FROM family_member AS target
      JOIN "user" AS target_user ON target_user.id = target.user_id
      WHERE target.family_id = ? AND target.user_id = ?
        AND target.role = 'member' AND target_user.is_active = 1
    )
`;

// A family must retain at least one parent, even if two changes race.
const canChangeParent = `(role <> 'responsible' OR (
  SELECT count(*) FROM family_member AS parents
  WHERE parents.family_id = ? AND parents.role = 'responsible'
) > 1)`;

export const CHANGE_MEMBER_ROLE = `
  UPDATE family_member SET role = ?
  WHERE family_id = ? AND user_id = ? AND role <> ?
    AND ? = 'member'
    AND ${parent} AND ${canChangeParent}
`;
export const REMOVE_MEMBER = `
  DELETE FROM family_member WHERE family_id = ? AND user_id = ?
    AND ${parent} AND ${canChangeParent}
`;
