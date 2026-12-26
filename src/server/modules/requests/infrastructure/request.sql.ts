// All writes check active membership and state in the same SQL statement.
const activeMember = `EXISTS (
  SELECT 1 FROM family_member m JOIN "user" u ON u.id = m.user_id
  WHERE m.family_id = ? AND m.user_id = ? AND u.is_active = 1
)`;
export const LIST_REQUESTS = `
 SELECT r.id, r.item_id AS itemId, item.category_id AS categoryId, r.title, r.quantity, r.unit, r.created_at AS createdAt, r.status, r.requested_by AS requestedById, coalesce(nullif(trim(requester.display_name), ''), requester.name) AS requestedByName,
 r.purchased_by AS purchasedById, coalesce(nullif(trim(purchaser.display_name), ''), purchaser.name) AS purchasedByName
 FROM family_request r JOIN "user" requester ON requester.id = r.requested_by
 JOIN request_item item ON item.id = r.item_id AND item.family_id = r.family_id
 LEFT JOIN "user" purchaser ON purchaser.id = r.purchased_by
 WHERE r.family_id = ? AND r.status = ? AND ${activeMember} ORDER BY r.created_at DESC, r.id DESC
`;
export const LIST_REQUESTS_BY_CATEGORY = LIST_REQUESTS.replace(
  'AND r.status = ?',
  'AND r.status = ? AND item.category_id = ?',
);
const pageFilter = "AND (? = '' OR instr(lower(r.title || ' ' || r.id), lower(?)) > 0)";
const pageLimit = 'ORDER BY r.created_at DESC, r.id DESC LIMIT ? OFFSET ?';
export const LIST_REQUESTS_PAGED = LIST_REQUESTS.replace(
  'ORDER BY r.created_at DESC, r.id DESC',
  `${pageFilter} ${pageLimit}`,
);
export const LIST_REQUESTS_BY_CATEGORY_PAGED = LIST_REQUESTS_BY_CATEGORY.replace(
  'ORDER BY r.created_at DESC, r.id DESC',
  `${pageFilter} ${pageLimit}`,
);
export const COUNT_REQUESTS = `
 SELECT COUNT(*) AS total
 FROM family_request r
 JOIN request_item item ON item.id = r.item_id AND item.family_id = r.family_id
 WHERE r.family_id = ? AND r.status = ? AND ${activeMember} ${pageFilter}
`;
export const COUNT_REQUESTS_BY_CATEGORY = COUNT_REQUESTS.replace(
  'AND r.status = ?',
  'AND r.status = ? AND item.category_id = ?',
);
export const CREATE_LINKED_REQUEST = `INSERT INTO family_request (id, family_id, requested_by, title, quantity, unit, item_id)
 SELECT ?, i.family_id, ?, i.title, ?, ?, i.id FROM request_item i WHERE i.family_id = ? AND i.id = ? AND ${activeMember}`;
export const CREATE_LINKED_REQUESTS = `
 WITH requested AS (
   SELECT
     json_extract(value, '$.id') AS id,
     json_extract(value, '$.itemId') AS item_id,
     json_extract(value, '$.quantity') AS quantity,
     json_extract(value, '$.unit') AS unit
   FROM json_each(?)
 ),
 matched AS (
   SELECT requested.id, requested.item_id, requested.quantity, requested.unit, item.family_id, item.title
   FROM requested
   JOIN request_item item ON item.family_id = ? AND item.id = requested.item_id
 )
 INSERT INTO family_request (id, family_id, requested_by, title, quantity, unit, item_id)
 SELECT matched.id, matched.family_id, ?, matched.title, matched.quantity, matched.unit, matched.item_id
 FROM matched
 WHERE ${activeMember}
   AND (SELECT COUNT(*) FROM requested) = (SELECT COUNT(*) FROM matched)
`;
const scope = `id = ? AND family_id = ? AND ${activeMember}`;
export const PURCHASE_REQUEST = `UPDATE family_request SET status = 'purchased', purchased_by = ?
 WHERE ${scope} AND status = 'open'`;
export const EDIT_LINKED_REQUEST = `UPDATE family_request SET title = CASE WHEN item_id = ? THEN title ELSE (SELECT title FROM request_item WHERE id = ? AND family_id = ?) END, quantity = ?, unit = ?, item_id = ?
 WHERE ${scope} AND status = 'open' AND requested_by = ? AND EXISTS (SELECT 1 FROM request_item WHERE id = ? AND family_id = ?)`;
export const DELETE_REQUEST = `DELETE FROM family_request WHERE ${scope} AND status = 'open' AND requested_by = ?`;
