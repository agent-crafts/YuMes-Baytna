CREATE TABLE user (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  display_name TEXT,
  phone TEXT,
  email TEXT NOT NULL UNIQUE,
  email_verified INTEGER NOT NULL,
  image TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  app_role TEXT NOT NULL DEFAULT 'user' CHECK (app_role IN ('admin', 'user')),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

CREATE TABLE session (
  id TEXT PRIMARY KEY NOT NULL,
  expires_at INTEGER NOT NULL,
  token TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE
);

CREATE INDEX session_user_idx ON session(user_id);

CREATE TABLE account (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  access_token TEXT,
  refresh_token TEXT,
  id_token TEXT,
  access_token_expires_at INTEGER,
  refresh_token_expires_at INTEGER,
  scope TEXT,
  password TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(provider_id, account_id)
);

CREATE INDEX account_user_idx ON account(user_id);

CREATE TRIGGER revoke_inactive_user_sessions
AFTER UPDATE OF is_active ON "user" WHEN NEW.is_active = 0
BEGIN
  DELETE FROM "session" WHERE user_id = NEW.id;
END;

CREATE TRIGGER reject_inactive_user_session
BEFORE INSERT ON "session"
WHEN NOT EXISTS (SELECT 1 FROM "user" WHERE id = NEW.user_id AND is_active = 1)
BEGIN
  SELECT RAISE(ABORT, 'account_inactive');
END;
