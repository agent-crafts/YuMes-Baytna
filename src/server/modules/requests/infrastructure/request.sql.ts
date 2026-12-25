// All writes check active membership and state in the same SQL statement.
const activeMember = `EXISTS (
  SELECT 1 FROM family_member m JOIN "user" u ON u.id = m.user_id
  WHERE m.family_id = ? AND m.user_id = ? AND u.is_active = 1
)`;
export const LIST_REQUESTS = `
 SELECT r.id, r.title, r.quantity, r.unit, r.created_at AS createdAt, r.status, r.requested_by AS requestedById, requester.name AS requestedByName,
 r.claimed_by AS claimedById, claimer.name AS claimedByName,
 r.purchased_by AS purchasedById, purchaser.name AS purchasedByName
 FROM family_request r JOIN "user" requester ON requester.id = r.requested_by
 LEFT JOIN "user" claimer ON claimer.id = r.claimed_by
 LEFT JOIN "user" purchaser ON purchaser.id = r.purchased_by
 WHERE r.family_id = ? AND ${activeMember} ORDER BY r.created_at DESC, r.id DESC
`;
export const CREATE_REQUEST = `INSERT INTO family_request (id, family_id, requested_by, title, quantity, unit)
 SELECT ?, ?, ?, ?, ?, ? WHERE ${activeMember}`;
const scope = `id = ? AND family_id = ? AND ${activeMember}`;
export const CLAIM_REQUEST = `UPDATE family_request SET status = 'claimed', claimed_by = ?
 WHERE ${scope} AND status = 'open'`;
export const RELEASE_REQUEST = `UPDATE family_request SET status = 'open', claimed_by = NULL
 WHERE ${scope} AND status = 'claimed' AND claimed_by = ?`;
export const PURCHASE_REQUEST = `UPDATE family_request SET status = 'purchased', purchased_by = ?
 WHERE ${scope} AND (status = 'open' OR (status = 'claimed' AND claimed_by = ?))`;
export const EDIT_REQUEST = `UPDATE family_request SET title = ?, quantity = ?, unit = ?
 WHERE ${scope} AND status = 'open' AND requested_by = ?`;
export const DELETE_REQUEST = `DELETE FROM family_request WHERE ${scope} AND status = 'open' AND requested_by = ?`;

export const LIST_CATALOG = `SELECT title, unit FROM family_request_item WHERE family_id = ? AND ${activeMember} ORDER BY title`;
