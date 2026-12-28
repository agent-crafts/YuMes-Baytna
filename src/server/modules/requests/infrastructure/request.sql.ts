// All writes check active membership and state in the same SQL statement.
const activeMember = `EXISTS (
  SELECT 1 FROM family_member m JOIN "user" u ON u.id = m.user_id
  WHERE m.family_id = ? AND m.user_id = ? AND u.is_active = 1
)`;
const SELECTED_CATEGORIES_CTE = `
selected_categories AS (
  SELECT
    selection.family_id,
    category.id AS category_id
  FROM family_request_category AS selection
  JOIN request_category_catalog AS category
    ON category.id = selection.category_id
  WHERE selection.family_id = ? AND selection.is_selected = 1 AND category.is_active = 1
)
`;
export const LIST_REQUESTS = `
 SELECT r.id, r.item_id AS itemId, item_catalog.category_id AS categoryId,
 coalesce(family_category.name_override, category.name) AS categoryName,
 json_array(coalesce(family_category.name_override, category.name)) AS categoryPath,
 r.title, r.quantity, r.unit, r.created_at AS createdAt, r.status,
 r.purchased_at AS purchasedAt,
 r.requested_by AS requestedById, coalesce(nullif(trim(requester.display_name), ''), requester.name) AS requestedByName,
 r.purchased_by AS purchasedById, coalesce(nullif(trim(purchaser.display_name), ''), purchaser.name) AS purchasedByName
 FROM family_request r JOIN "user" requester ON requester.id = r.requested_by
 JOIN family_request_item AS selected_item
   ON selected_item.family_id = r.family_id AND selected_item.id = r.item_id
 JOIN request_item_catalog AS item_catalog ON item_catalog.id = selected_item.item_id
 LEFT JOIN family_request_category AS family_category
   ON family_category.family_id = r.family_id
     AND family_category.category_id = item_catalog.category_id
 JOIN request_category_catalog AS category ON category.id = item_catalog.category_id
 LEFT JOIN "user" purchaser ON purchaser.id = r.purchased_by
 WHERE r.family_id = ? AND r.status = ? AND ${activeMember} ORDER BY r.created_at DESC, r.id DESC
`;
export const LIST_REQUESTS_BY_CATEGORY = LIST_REQUESTS.replace(
  'AND r.status = ?',
  'AND r.status = ? AND item_catalog.category_id = ?',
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
 JOIN family_request_item AS selected_item
   ON selected_item.family_id = r.family_id AND selected_item.id = r.item_id
 JOIN request_item_catalog AS item_catalog ON item_catalog.id = selected_item.item_id
 WHERE r.family_id = ? AND r.status = ? AND ${activeMember} ${pageFilter}
`;
export const COUNT_REQUESTS_BY_CATEGORY = COUNT_REQUESTS.replace(
  'AND r.status = ?',
  'AND r.status = ? AND item_catalog.category_id = ?',
);
export const CREATE_LINKED_REQUEST = `WITH ${SELECTED_CATEGORIES_CTE}
INSERT INTO family_request (
  id, family_id, requested_by, title, quantity, unit, item_id
)
SELECT ?, item.family_id, ?, coalesce(item.title_override, catalog.title), ?, ?, item.id
FROM family_request_item AS item
JOIN request_item_catalog AS catalog
  ON catalog.id = item.item_id AND catalog.is_active = 1
JOIN selected_categories
  ON selected_categories.family_id = item.family_id
    AND selected_categories.category_id = catalog.category_id
WHERE item.family_id = ? AND item.id = ? AND item.is_selected = 1 AND ${activeMember}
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
 ${SELECTED_CATEGORIES_CTE},
 matched AS (
   SELECT
     requested.id,
     requested.item_id,
     requested.quantity,
     requested.unit,
     item.family_id,
     coalesce(item.title_override, catalog.title) AS title
   FROM requested
   JOIN family_request_item AS item
     ON item.family_id = ? AND item.id = requested.item_id AND item.is_selected = 1
   JOIN request_item_catalog AS catalog
     ON catalog.id = item.item_id AND catalog.is_active = 1
   JOIN selected_categories
     ON selected_categories.family_id = item.family_id
       AND selected_categories.category_id = catalog.category_id
 )
 INSERT INTO family_request (
   id, family_id, requested_by, title, quantity, unit, item_id
 )
 SELECT
   matched.id,
   matched.family_id,
   ?,
   matched.title,
   matched.quantity,
   matched.unit,
   matched.item_id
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
export const PURCHASE_REQUEST = `UPDATE family_request
 SET status = 'purchased', purchased_by = ?, purchased_at = unixepoch()
 WHERE ${scope} AND status = 'open'`;
export const EDIT_LINKED_REQUEST = `WITH ${SELECTED_CATEGORIES_CTE}
UPDATE family_request
SET title = CASE WHEN item_id = ? THEN title ELSE (
      SELECT coalesce(item.title_override, catalog.title)
      FROM family_request_item AS item
      JOIN request_item_catalog AS catalog
        ON catalog.id = item.item_id AND catalog.is_active = 1
      WHERE item.id = ? AND item.family_id = ? AND item.is_selected = 1
    ) END,
    quantity = ?,
    unit = ?,
    item_id = ?
WHERE ${scope}
  AND status = 'open'
  AND requested_by = ?
  AND (
    item_id = ?
    OR EXISTS (
      SELECT 1 FROM family_request_item AS item
      JOIN request_item_catalog AS catalog
        ON catalog.id = item.item_id AND catalog.is_active = 1
      JOIN selected_categories
        ON selected_categories.family_id = item.family_id
          AND selected_categories.category_id = catalog.category_id
        WHERE item.id = ? AND item.family_id = ? AND item.is_selected = 1
    )
  )`;
export const DELETE_REQUEST = `DELETE FROM family_request WHERE ${scope} AND status = 'open' AND requested_by = ?`;
