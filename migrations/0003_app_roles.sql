ALTER TABLE "user" ADD COLUMN app_role TEXT NOT NULL DEFAULT 'user'
  CHECK (app_role IN ('admin', 'user'));

-- Keep audit history even if an account is later deleted.
CREATE TABLE app_role_audit (
  id TEXT PRIMARY KEY NOT NULL,
  actor_user_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  previous_role TEXT NOT NULL CHECK (previous_role IN ('admin', 'user')),
  new_role TEXT NOT NULL CHECK (new_role IN ('admin', 'user')),
  created_at INTEGER NOT NULL
);
CREATE INDEX app_role_audit_created_idx ON app_role_audit(created_at);
