-- Additive foundation: keep the existing request/catalog API operational until cutover.
CREATE TABLE request_category (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL REFERENCES family(id) ON DELETE CASCADE,
  name TEXT NOT NULL COLLATE NOCASE CHECK (length(trim(name)) BETWEEN 2 AND 160),
  UNIQUE (family_id, id),
  UNIQUE (family_id, name)
);

CREATE TABLE request_item (
  id TEXT PRIMARY KEY NOT NULL,
  family_id TEXT NOT NULL,
  category_id TEXT NOT NULL,
  title TEXT NOT NULL COLLATE NOCASE CHECK (length(trim(title)) BETWEEN 2 AND 160),
  default_unit TEXT NOT NULL CHECK (default_unit IN ('piece', 'kg', 'g', 'liter', 'ml', 'pack', 'tray', 'box', 'bottle', 'bag', 'sack')),
  UNIQUE (family_id, id),
  UNIQUE (family_id, category_id, title),
  FOREIGN KEY (family_id, category_id) REFERENCES request_category(family_id, id) ON DELETE CASCADE
);

-- Existing catalog entries have no classification; preserve them under Other.
INSERT INTO request_category (id, family_id, name)
SELECT lower(hex(randomblob(16))), id, 'أخرى' FROM family;

INSERT INTO request_item (id, family_id, category_id, title, default_unit)
SELECT lower(hex(randomblob(16))), i.family_id, c.id, i.title, i.unit
FROM family_request_item i
JOIN request_category c ON c.family_id = i.family_id AND c.name = 'أخرى';

-- Request linkage and legacy catalog retirement are intentionally deferred to
-- the request API cutover, when all writers can supply a validated item ID.
