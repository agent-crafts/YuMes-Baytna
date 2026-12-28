CREATE TABLE family_request (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 160),
  requested_by TEXT NOT NULL REFERENCES "user"(id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'purchased')),
  purchased_by TEXT REFERENCES "user"(id),
  purchased_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  quantity REAL NOT NULL DEFAULT 1 CHECK (quantity > 0 AND quantity <= 999999),
  unit TEXT NOT NULL DEFAULT 'piece',
  FOREIGN KEY (family_id, item_id) REFERENCES family_request_item(family_id, id),
  CHECK (
    (status = 'open' AND purchased_by IS NULL AND purchased_at IS NULL)
    OR (status = 'purchased' AND purchased_by IS NOT NULL AND purchased_at IS NOT NULL)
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
