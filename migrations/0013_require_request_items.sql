INSERT OR IGNORE INTO request_category (id, family_id, name)
SELECT lower(hex(randomblob(16))), id, 'أخرى' FROM family;
INSERT OR IGNORE INTO request_item (id, family_id, category_id, title, default_unit)
SELECT lower(hex(randomblob(16))), i.family_id, c.id, i.title, i.unit
FROM family_request_item i JOIN request_category c ON c.family_id = i.family_id AND c.name = 'أخرى'
WHERE NOT EXISTS (SELECT 1 FROM request_item x WHERE x.family_id = i.family_id AND x.title = i.title COLLATE NOCASE);
INSERT OR IGNORE INTO request_item (id, family_id, category_id, title, default_unit)
SELECT lower(hex(randomblob(16))), r.family_id, c.id, r.title, r.unit
FROM family_request r JOIN request_category c ON c.family_id = r.family_id AND c.name = 'أخرى'
WHERE r.item_id IS NULL AND NOT EXISTS (SELECT 1 FROM request_item x WHERE x.family_id = r.family_id AND x.title = r.title COLLATE NOCASE);
UPDATE family_request SET item_id = (
 SELECT i.id FROM request_item i WHERE i.family_id = family_request.family_id AND i.title = family_request.title COLLATE NOCASE ORDER BY i.id LIMIT 1
) WHERE item_id IS NULL;

DROP TRIGGER family_request_catalog_insert;
DROP TRIGGER family_request_catalog_update;
DROP TABLE family_request_item;

CREATE TRIGGER family_request_item_required_insert BEFORE INSERT ON family_request
WHEN NEW.item_id IS NULL
BEGIN SELECT RAISE(ABORT, 'request_item_required'); END;
CREATE TRIGGER family_request_item_required_update BEFORE UPDATE OF item_id ON family_request
WHEN NEW.item_id IS NULL
BEGIN SELECT RAISE(ABORT, 'request_item_required'); END;
