CREATE TABLE request_category_catalog (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL COLLATE NOCASE CHECK (length(trim(name)) BETWEEN 2 AND 160),
  icon_key TEXT NOT NULL DEFAULT 'general',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
);

CREATE UNIQUE INDEX request_category_catalog_name_idx
  ON request_category_catalog(name COLLATE NOCASE);

CREATE TABLE family_request_category (
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES request_category_catalog(id) ON DELETE RESTRICT,
  is_selected INTEGER NOT NULL DEFAULT 1 CHECK (is_selected IN (0, 1)),
  name_override TEXT CHECK (
    name_override IS NULL OR length(trim(name_override)) BETWEEN 2 AND 160
  ),
  PRIMARY KEY (family_id, category_id)
);

CREATE INDEX family_request_category_selected_idx
  ON family_request_category(family_id, is_selected, category_id);
