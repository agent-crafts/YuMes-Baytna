CREATE TABLE family (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL
);

CREATE TABLE family_member (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('responsible', 'member'))
);

CREATE UNIQUE INDEX family_member_family_user_idx ON family_member(family_id, user_id);
CREATE INDEX family_member_user_idx ON family_member(user_id);
