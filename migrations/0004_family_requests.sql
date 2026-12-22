CREATE TABLE family_request (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  requested_by TEXT NOT NULL REFERENCES "user"(id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'claimed', 'purchased')),
  claimed_by TEXT REFERENCES "user"(id),
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX family_request_family_created_idx ON family_request(family_id, created_at);
