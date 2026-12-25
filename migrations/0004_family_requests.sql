CREATE TABLE family_request (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 160),
  requested_by TEXT NOT NULL REFERENCES "user"(id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'claimed', 'purchased')),
  claimed_by TEXT REFERENCES "user"(id),
  purchased_by TEXT REFERENCES "user"(id),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (
    (status = 'open' AND claimed_by IS NULL AND purchased_by IS NULL)
    OR (status = 'claimed' AND claimed_by IS NOT NULL AND purchased_by IS NULL)
    OR (status = 'purchased' AND purchased_by IS NOT NULL AND (claimed_by IS NULL OR claimed_by = purchased_by))
  )
);
CREATE INDEX family_request_family_created_idx ON family_request(family_id, created_at);
