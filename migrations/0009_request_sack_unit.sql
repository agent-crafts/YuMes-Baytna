DROP TRIGGER family_request_catalog_insert;
DROP TRIGGER family_request_catalog_update;

CREATE TABLE family_request_next (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 160),
  requested_by TEXT NOT NULL REFERENCES "user"(id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'purchased')),
  purchased_by TEXT REFERENCES "user"(id),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  quantity REAL NOT NULL DEFAULT 1 CHECK (quantity > 0 AND quantity <= 999999),
  unit TEXT NOT NULL DEFAULT 'piece' CHECK (unit IN ('piece', 'kg', 'g', 'liter', 'ml', 'pack', 'tray', 'box', 'bottle', 'bag', 'sack')),
  CHECK (
    (status = 'open' AND purchased_by IS NULL)
    OR (status = 'purchased' AND purchased_by IS NOT NULL)
  )
);

INSERT INTO family_request_next (id, family_id, title, requested_by, status, purchased_by, created_at, quantity, unit)
SELECT id, family_id, title, requested_by,
  status,
  purchased_by, created_at, quantity, unit
FROM family_request;

DROP TABLE family_request;
ALTER TABLE family_request_next RENAME TO family_request;
CREATE INDEX family_request_family_created_idx ON family_request(family_id, created_at);
CREATE INDEX family_request_family_status_created_idx ON family_request(family_id, status, created_at DESC, id DESC);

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
