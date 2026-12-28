// All writes check active membership and state in the same SQL statement.
const activeMember = `EXISTS (
  SELECT 1 FROM family_member m JOIN "user" u ON u.id = m.user_id
  WHERE m.family_id = ? AND m.user_id = ? AND u.is_active = 1
)`;
const CATEGORY_PATHS_CTES = `
category_paths AS (
  SELECT
    selection.family_id,
    category.id AS category_id,
    coalesce(selection.name_override, category.name) AS category_name,
    json_array(coalesce(selection.name_override, category.name)) AS path
  FROM family_request_category AS selection
  JOIN request_category_catalog AS category
    ON category.id = selection.category_id
  WHERE selection.family_id = ? AND selection.is_selected = 1 AND category.is_active = 1
)
`;
export const LIST_REQUESTS = `
 SELECT r.id, r.item_id AS itemId, r.category_id_snapshot AS categoryId,
 r.category_name_snapshot AS categoryName, r.category_path_snapshot AS categoryPath,
 r.title, r.quantity, r.unit, r.created_at AS createdAt, r.status,
 r.requested_by AS requestedById, coalesce(nullif(trim(requester.display_name), ''), requester.name) AS requestedByName,
 r.purchased_by AS purchasedById, coalesce(nullif(trim(purchaser.display_name), ''), purchaser.name) AS purchasedByName
 FROM family_request r JOIN "user" requester ON requester.id = r.requested_by
 LEFT JOIN "user" purchaser ON purchaser.id = r.purchased_by
 WHERE r.family_id = ? AND r.status = ? AND ${activeMember} ORDER BY r.created_at DESC, r.id DESC
`;
export const LIST_REQUESTS_BY_CATEGORY = LIST_REQUESTS.replace(
  'AND r.status = ?',
  'AND r.status = ? AND r.category_id_snapshot = ?',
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
 WHERE r.family_id = ? AND r.status = ? AND ${activeMember} ${pageFilter}
`;
export const COUNT_REQUESTS_BY_CATEGORY = COUNT_REQUESTS.replace(
  'AND r.status = ?',
  'AND r.status = ? AND r.category_id_snapshot = ?',
);
export const CREATE_LINKED_REQUEST = `WITH ${CATEGORY_PATHS_CTES}
INSERT INTO family_request (
  id, family_id, requested_by, title, quantity, unit, item_id,
  category_id_snapshot, category_name_snapshot, category_path_snapshot
)
SELECT ?, item.family_id, ?, item.title, ?, ?, item.id,
  category_paths.category_id, category_paths.category_name, category_paths.path
FROM request_item AS item
JOIN category_paths
  ON category_paths.family_id = item.family_id
    AND category_paths.category_id = item.category_id
WHERE item.family_id = ? AND item.id = ? AND ${activeMember}
ON CONFLICT(family_id, item_id, unit) WHERE status = 'open'
DO UPDATE SET quantity = family_request.quantity + excluded.quantity
  WHERE family_request.quantity + excluded.quantity <= 999999`;
export const REQUEST_QUANTITY_OVERFLOW = `
 WITH requested AS (
   SELECT
     json_extract(value, '$.itemId') AS item_id,
     json_extract(value, '$.quantity') AS quantity,
     json_extract(value, '$.unit') AS unit
   FROM json_each(?)
 )
 SELECT 1
 FROM requested
 JOIN family_request existing
   ON existing.family_id = ?
   AND existing.item_id = requested.item_id
   AND existing.unit = requested.unit
   AND existing.status = 'open'
 WHERE existing.quantity + requested.quantity > 999999
   AND ${activeMember}
 LIMIT 1
`;
export const CREATE_LINKED_REQUESTS = `
 WITH requested AS (
   SELECT
     json_extract(value, '$.id') AS id,
     json_extract(value, '$.itemId') AS item_id,
     json_extract(value, '$.quantity') AS quantity,
     json_extract(value, '$.unit') AS unit
   FROM json_each(?)
 ),
 ${CATEGORY_PATHS_CTES},
 matched AS (
   SELECT
     requested.id,
     requested.item_id,
     requested.quantity,
     requested.unit,
     item.family_id,
     item.title,
     category_paths.category_id,
     category_paths.category_name,
     category_paths.path
   FROM requested
   JOIN request_item item ON item.family_id = ? AND item.id = requested.item_id
   JOIN category_paths
     ON category_paths.family_id = item.family_id
       AND category_paths.category_id = item.category_id
 )
 INSERT INTO family_request (
   id, family_id, requested_by, title, quantity, unit, item_id,
   category_id_snapshot, category_name_snapshot, category_path_snapshot
 )
 SELECT
   matched.id,
   matched.family_id,
   ?,
   matched.title,
   matched.quantity,
   matched.unit,
   matched.item_id,
   matched.category_id,
   matched.category_name,
   matched.path
 FROM matched
 WHERE ${activeMember}
   AND (SELECT COUNT(*) FROM requested) = (SELECT COUNT(*) FROM matched)
   AND NOT EXISTS (
     SELECT 1
     FROM family_request existing
     JOIN requested
       ON existing.item_id = requested.item_id
       AND existing.unit = requested.unit
     WHERE existing.family_id = ?
       AND existing.status = 'open'
       AND existing.quantity + requested.quantity > 999999
   )
 ON CONFLICT(family_id, item_id, unit) WHERE status = 'open'
 DO UPDATE SET quantity = family_request.quantity + excluded.quantity
   WHERE family_request.quantity + excluded.quantity <= 999999
`;
const scope = `family_request.id = ? AND family_request.family_id = ? AND ${activeMember}`;
export const PURCHASE_REQUEST = `UPDATE family_request SET status = 'purchased', purchased_by = ?
 WHERE ${scope} AND status = 'open'`;
export const EDIT_LINKED_REQUEST = `WITH ${CATEGORY_PATHS_CTES}
UPDATE family_request
SET title = CASE WHEN item_id = ? THEN title ELSE (
      SELECT item.title FROM request_item AS item
      WHERE item.id = ? AND item.family_id = ?
    ) END,
    quantity = ?,
    unit = ?,
    item_id = ?,
    category_id_snapshot = CASE WHEN item_id = ? THEN category_id_snapshot ELSE (
      SELECT item.category_id FROM request_item AS item
      WHERE item.id = ? AND item.family_id = ?
    ) END,
    category_name_snapshot = CASE WHEN item_id = ? THEN category_name_snapshot ELSE (
      SELECT category_paths.category_name
      FROM request_item AS item
      JOIN category_paths
        ON category_paths.family_id = item.family_id
          AND category_paths.category_id = item.category_id
      WHERE item.id = ? AND item.family_id = ?
    ) END,
    category_path_snapshot = CASE WHEN item_id = ? THEN category_path_snapshot ELSE (
      SELECT category_paths.path
      FROM request_item AS item
      JOIN category_paths
        ON category_paths.family_id = item.family_id
          AND category_paths.category_id = item.category_id
      WHERE item.id = ? AND item.family_id = ?
    ) END
WHERE ${scope}
  AND status = 'open'
  AND requested_by = ?
  AND (
    item_id = ?
    OR EXISTS (
      SELECT 1 FROM request_item AS item
      JOIN category_paths
        ON category_paths.family_id = item.family_id
          AND category_paths.category_id = item.category_id
      WHERE item.id = ? AND item.family_id = ?
    )
  )`;
export const DELETE_REQUEST = `DELETE FROM family_request WHERE ${scope} AND status = 'open' AND requested_by = ?`;
