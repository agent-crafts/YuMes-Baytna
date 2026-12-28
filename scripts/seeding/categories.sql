-- Optional shared catalog. Does not select categories for any home.
INSERT INTO request_category_catalog (id, name, icon_key)
VALUES
  ('seed:category:groceries', 'بقالة', 'groceries'),
  ('seed:category:spices', 'عطارة', 'spices'),
  ('seed:category:meat-poultry', 'لحوم ودواجن', 'meat-poultry'),
  ('seed:category:cleaning', 'منظفات', 'cleaning'),
  ('seed:category:bakery', 'مخبوزات', 'bakery'),
  ('seed:category:fish', 'أسماك', 'fish'),
  ('seed:category:produce', 'خضار وفاكهة', 'produce'),
  ('seed:category:packaging', 'أكياس وتغليف', 'packaging')
ON CONFLICT(id) DO UPDATE
SET icon_key = excluded.icon_key
WHERE request_category_catalog.icon_key = 'general';
