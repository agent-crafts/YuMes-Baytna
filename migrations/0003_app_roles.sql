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

ALTER TABLE "user" ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1
  CHECK (is_active IN (0, 1));

CREATE TABLE user_status_audit (
  id TEXT PRIMARY KEY NOT NULL,
  actor_user_id TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  is_active INTEGER NOT NULL CHECK (is_active IN (0, 1)),
  created_at INTEGER NOT NULL
);
CREATE INDEX user_status_audit_created_idx ON user_status_audit(created_at);

-- Revoke sessions even when an operator disables an account directly in D1.
CREATE TRIGGER revoke_inactive_user_sessions
AFTER UPDATE OF is_active ON "user" WHEN NEW.is_active = 0
BEGIN
  DELETE FROM "session" WHERE user_id = NEW.id;
END;

-- A concurrent sign-in cannot create a session after deactivation.
CREATE TRIGGER reject_inactive_user_session
BEFORE INSERT ON "session"
WHEN NOT EXISTS (SELECT 1 FROM "user" WHERE id = NEW.user_id AND is_active = 1)
BEGIN
  SELECT RAISE(ABORT, 'account_inactive');
END;
