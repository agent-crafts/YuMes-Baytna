CREATE TABLE request_item_catalog (
  id TEXT PRIMARY KEY NOT NULL,
  category_id TEXT NOT NULL REFERENCES request_category_catalog(id) ON DELETE RESTRICT,
  title TEXT NOT NULL COLLATE NOCASE CHECK (length(trim(title)) BETWEEN 2 AND 160),
  default_unit TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  UNIQUE (category_id, title)
);

CREATE TABLE family_request_item (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES request_item_catalog(id) ON DELETE RESTRICT,
  is_selected INTEGER NOT NULL DEFAULT 1 CHECK (is_selected IN (0, 1)),
  title_override TEXT CHECK (
    title_override IS NULL OR length(trim(title_override)) BETWEEN 2 AND 160
  ),
  UNIQUE (family_id, id),
  UNIQUE (family_id, item_id)
);

CREATE INDEX family_request_item_selected_idx
  ON family_request_item(family_id, is_selected, item_id);

CREATE TRIGGER family_request_item_catalog_insert
BEFORE INSERT ON family_request_item
WHEN NOT EXISTS (
  SELECT 1
  FROM request_item_catalog AS catalog
  JOIN family_request_category AS selection
    ON selection.family_id = NEW.family_id
    AND selection.category_id = catalog.category_id
  JOIN request_category_catalog AS category
    ON category.id = catalog.category_id
  WHERE catalog.id = NEW.item_id
    AND catalog.is_active = 1
    AND selection.is_selected = 1
    AND category.is_active = 1
)
BEGIN
  SELECT RAISE(ABORT, 'invalid_catalog_item');
END;

CREATE TRIGGER family_request_item_catalog_update
BEFORE UPDATE OF item_id ON family_request_item
WHEN NOT EXISTS (
  SELECT 1
  FROM request_item_catalog AS catalog
  JOIN family_request_category AS selection
    ON selection.family_id = NEW.family_id
    AND selection.category_id = catalog.category_id
  JOIN request_category_catalog AS category
    ON category.id = catalog.category_id
  WHERE catalog.id = NEW.item_id
    AND catalog.is_active = 1
    AND selection.is_selected = 1
    AND category.is_active = 1
)
BEGIN
  SELECT RAISE(ABORT, 'invalid_catalog_item');
END;
