-- Reconcile catalog entries created since the additive migration.
INSERT OR IGNORE INTO request_category (id, family_id, name)
SELECT lower(hex(randomblob(16))), id, 'أخرى' FROM family;
INSERT OR IGNORE INTO request_item (id, family_id, category_id, title, default_unit)
SELECT lower(hex(randomblob(16))), i.family_id, c.id, i.title, i.unit
FROM family_request_item i JOIN request_category c ON c.family_id = i.family_id AND c.name = 'أخرى'
WHERE NOT EXISTS (SELECT 1 FROM request_item x WHERE x.family_id = i.family_id AND x.title = i.title COLLATE NOCASE);

ALTER TABLE family_request ADD COLUMN item_id TEXT REFERENCES request_item(id) ON DELETE RESTRICT;
UPDATE family_request SET item_id = (
  SELECT i.id FROM request_item i WHERE i.family_id = family_request.family_id AND i.title = family_request.title COLLATE NOCASE
  ORDER BY i.id LIMIT 1
);
CREATE INDEX family_request_item_idx ON family_request(family_id, item_id, status, created_at DESC);
CREATE TRIGGER family_request_item_scope_insert BEFORE INSERT ON family_request
WHEN NEW.item_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM request_item i WHERE i.id = NEW.item_id AND i.family_id = NEW.family_id)
BEGIN SELECT RAISE(ABORT, 'invalid_request_item'); END;
CREATE TRIGGER family_request_item_scope_update BEFORE UPDATE OF item_id, family_id ON family_request
WHEN NEW.item_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM request_item i WHERE i.id = NEW.item_id AND i.family_id = NEW.family_id)
BEGIN SELECT RAISE(ABORT, 'invalid_request_item'); END;
