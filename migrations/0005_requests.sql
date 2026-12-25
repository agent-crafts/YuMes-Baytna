-- Consolidated request catalog and lifecycle schema.
-- Upgrade the original 0004 request table while preserving existing requests.

CREATE TABLE request_category (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  name TEXT NOT NULL COLLATE NOCASE CHECK (length(trim(name)) BETWEEN 2 AND 160),
  UNIQUE (family_id, id),
  UNIQUE (family_id, name)
);

CREATE TABLE request_item (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL,
  title TEXT NOT NULL COLLATE NOCASE CHECK (length(trim(title)) BETWEEN 2 AND 160),
  default_unit TEXT NOT NULL CHECK (default_unit IN ('piece', 'kg', 'g', 'liter', 'ml', 'pack', 'tray', 'box', 'bottle', 'bag', 'sack')),
  UNIQUE (family_id, id),
  UNIQUE (family_id, category_id, title),
  FOREIGN KEY (family_id, category_id) REFERENCES request_category(family_id, id) ON DELETE CASCADE
);

WITH defaults(name) AS (VALUES ('بقالة'), ('عطارة'), ('خضار وفاكهة'), ('لحوم ودواجن'), ('أسماك'), ('ألبان'), ('مخبوزات'), ('منظفات'), ('صيدلية'), ('أخرى'))
INSERT OR IGNORE INTO request_category (id, family_id, name)
SELECT lower(hex(randomblob(16))), family.id, defaults.name FROM family CROSS JOIN defaults;

CREATE TRIGGER family_default_request_categories AFTER INSERT ON family
BEGIN
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'بقالة');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'عطارة');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'خضار وفاكهة');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'لحوم ودواجن');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'أسماك');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'ألبان');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'مخبوزات');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'منظفات');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'صيدلية');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'أخرى');
END;


-- Classify existing requests under Other.
INSERT OR IGNORE INTO request_item (id, family_id, category_id, title, default_unit)
SELECT lower(hex(randomblob(16))), r.family_id, c.id, r.title, 'piece'
FROM family_request r
JOIN request_category c ON c.family_id = r.family_id AND c.name = 'أخرى'
ORDER BY r.created_at DESC, r.id DESC;

CREATE TABLE family_request_next (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 160),
  requested_by TEXT NOT NULL REFERENCES "user"(id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'purchased')),
  purchased_by TEXT REFERENCES "user"(id),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  quantity REAL NOT NULL DEFAULT 1 CHECK (quantity > 0 AND quantity <= 999999),
  unit TEXT NOT NULL DEFAULT 'piece' CHECK (unit IN ('piece', 'kg', 'g', 'liter', 'ml', 'pack', 'tray', 'box', 'bottle', 'bag', 'sack')),
  FOREIGN KEY (family_id, item_id) REFERENCES request_item(family_id, id),
  CHECK (
    (status = 'open' AND purchased_by IS NULL)
    OR (status = 'purchased' AND purchased_by IS NOT NULL)
  )
);

INSERT INTO family_request_next (
  id, family_id, item_id, title, requested_by, status, purchased_by, created_at, quantity, unit
)
SELECT r.id, r.family_id, i.id, r.title, r.requested_by,
  CASE WHEN r.status = 'claimed' THEN 'open' ELSE r.status END,
  r.purchased_by, r.created_at, 1, 'piece'
FROM family_request r
JOIN request_category c ON c.family_id = r.family_id AND c.name = 'أخرى'
JOIN request_item i ON i.family_id = r.family_id AND i.category_id = c.id AND i.title = r.title COLLATE NOCASE;

DROP TABLE family_request;
ALTER TABLE family_request_next RENAME TO family_request;

CREATE INDEX family_request_family_created_idx ON family_request(family_id, created_at);
CREATE INDEX family_request_family_status_created_idx ON family_request(family_id, status, created_at DESC, id DESC);
CREATE INDEX family_request_item_idx ON family_request(family_id, item_id, status, created_at DESC);
