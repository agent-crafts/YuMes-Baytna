-- Optional shared catalog. Does not select categories for any home.
INSERT INTO request_category_catalog (id, name, icon_key)
VALUES
  ('c024b038-d813-4542-90e6-db6ffb395e2f', 'بقالة', 'groceries'),
  ('3bf55be9-28c0-4037-8114-f692d68fa419', 'عطارة', 'spices'),
  ('e9ef3ea7-6583-4165-bd87-2974ab645708', 'لحوم ودواجن', 'meat-poultry'),
  ('3eac0d35-fbb6-4c70-83fd-86268efa61c1', 'منظفات', 'cleaning'),
  ('aeba1254-94b8-4df7-9e9d-c10cfcaadba2', 'مخبوزات', 'bakery'),
  ('37c42083-6e98-4316-a77c-d5c37d46142e', 'أسماك', 'fish'),
  ('1290dee0-e3a8-41a9-9de2-b238bf0babd1', 'خضار وفاكهة', 'produce'),
  ('8ed87ad3-0526-44e3-8129-7700ddec7a6d', 'أكياس وتغليف', 'packaging')
ON CONFLICT(id) DO UPDATE
SET icon_key = excluded.icon_key
WHERE request_category_catalog.icon_key = 'general';
