// All writes check active membership and state in the same SQL statement.
const activeMember = `EXISTS (
  SELECT 1 FROM family_member m JOIN "user" u ON u.id = m.user_id
  WHERE m.family_id = ? AND m.user_id = ? AND u.is_active = 1
)`;
export const LIST_REQUESTS = `
 SELECT r.id, r.item_id AS itemId, item.category_id AS categoryId, r.title, r.quantity, r.unit, r.created_at AS createdAt, r.status, r.requested_by AS requestedById, requester.name AS requestedByName,
 r.purchased_by AS purchasedById, purchaser.name AS purchasedByName
 FROM family_request r JOIN "user" requester ON requester.id = r.requested_by
 LEFT JOIN request_item item ON item.id = r.item_id AND item.family_id = r.family_id
 LEFT JOIN "user" purchaser ON purchaser.id = r.purchased_by
 WHERE r.family_id = ? AND r.status = ? AND ${activeMember} ORDER BY r.created_at DESC, r.id DESC
`;
export const LIST_REQUESTS_BY_CATEGORY = LIST_REQUESTS.replace("AND r.status = ?", "AND r.status = ? AND item.category_id = ?");
export const CREATE_LINKED_REQUEST = `INSERT INTO family_request (id, family_id, requested_by, title, quantity, unit, item_id)
 SELECT ?, i.family_id, ?, i.title, ?, ?, i.id FROM request_item i WHERE i.family_id = ? AND i.id = ? AND ${activeMember}`;
export const CREATE_REQUEST = `INSERT INTO family_request (id, family_id, requested_by, title, quantity, unit)
 SELECT ?, ?, ?, ?, ?, ? WHERE ${activeMember}`;
const scope = `id = ? AND family_id = ? AND ${activeMember}`;
export const PURCHASE_REQUEST = `UPDATE family_request SET status = 'purchased', purchased_by = ?
 WHERE ${scope} AND status = 'open'`;
export const EDIT_REQUEST = `UPDATE family_request SET title = ?, quantity = ?, unit = ?, item_id = CASE WHEN title = ? COLLATE NOCASE THEN item_id ELSE NULL END
 WHERE ${scope} AND status = 'open' AND requested_by = ?`;
export const EDIT_LINKED_REQUEST = `UPDATE family_request SET title = (SELECT title FROM request_item WHERE id = ? AND family_id = ?), quantity = ?, unit = ?, item_id = ?
 WHERE ${scope} AND status = 'open' AND requested_by = ? AND EXISTS (SELECT 1 FROM request_item WHERE id = ? AND family_id = ?)`;
export const DELETE_REQUEST = `DELETE FROM family_request WHERE ${scope} AND status = 'open' AND requested_by = ?`;

export const LIST_CATALOG = `SELECT title, unit FROM family_request_item WHERE family_id = ? AND ${activeMember} ORDER BY title`;
