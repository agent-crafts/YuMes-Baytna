CREATE TABLE request_item (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL,
  title TEXT NOT NULL COLLATE NOCASE CHECK (length(trim(title)) BETWEEN 2 AND 160),
  default_unit TEXT NOT NULL,
  UNIQUE (family_id, id),
  UNIQUE (family_id, category_id, title),
  FOREIGN KEY (family_id, category_id)
    REFERENCES family_request_category(family_id, category_id) ON DELETE CASCADE
);

CREATE TABLE family_request (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 160),
  requested_by TEXT NOT NULL REFERENCES "user"(id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'purchased')),
  purchased_by TEXT REFERENCES "user"(id),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  quantity REAL NOT NULL DEFAULT 1 CHECK (quantity > 0 AND quantity <= 999999),
  unit TEXT NOT NULL DEFAULT 'piece',
  category_id_snapshot TEXT NOT NULL,
  category_name_snapshot TEXT NOT NULL CHECK (length(trim(category_name_snapshot)) BETWEEN 2 AND 160),
  category_path_snapshot TEXT NOT NULL,
  FOREIGN KEY (family_id, item_id) REFERENCES request_item(family_id, id),
  CHECK (
    (status = 'open' AND purchased_by IS NULL)
    OR (status = 'purchased' AND purchased_by IS NOT NULL)
  )
);

CREATE INDEX family_request_family_created_idx ON family_request(family_id, created_at);
CREATE INDEX family_request_family_status_created_idx
  ON family_request(family_id, status, created_at DESC, id DESC);
CREATE INDEX family_request_item_idx
  ON family_request(family_id, item_id, status, created_at DESC);
CREATE UNIQUE INDEX family_request_open_item_unit_idx
  ON family_request(family_id, item_id, unit)
  WHERE status = 'open';
