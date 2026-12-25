CREATE TABLE family_request_item (
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  title TEXT NOT NULL COLLATE NOCASE,
  unit TEXT NOT NULL,
  PRIMARY KEY (family_id, title)
);
INSERT OR IGNORE INTO family_request_item (family_id, title, unit)
SELECT family_id, title, unit FROM family_request ORDER BY created_at DESC, id DESC;
CREATE TRIGGER family_request_catalog_insert AFTER INSERT ON family_request
BEGIN
  INSERT INTO family_request_item (family_id, title, unit)
  VALUES (NEW.family_id, NEW.title, NEW.unit)
  ON CONFLICT (family_id, title) DO UPDATE SET unit = excluded.unit;
END;
CREATE TRIGGER family_request_catalog_update AFTER UPDATE OF title, unit ON family_request
BEGIN
  INSERT INTO family_request_item (family_id, title, unit)
  VALUES (NEW.family_id, NEW.title, NEW.unit)
  ON CONFLICT (family_id, title) DO UPDATE SET unit = excluded.unit;
END;
