-- LOCAL TEST DATA ONLY. Deletes matching fixture users and their dependent records.
-- Audit history is retained. Back up any local data you need before running.
DELETE FROM "user"
WHERE id GLOB 'test-user-[0-9][0-9]'
  AND CAST(substr(id, -2) AS INTEGER) BETWEEN 1 AND 20
  AND email = 'user' || substr(id, -2) || '@seed.example.test';

-- Remove only empty fixture families with their original names.
DELETE FROM family
WHERE (id, name) IN (
  ('test-family-01', 'Hassan household'),
  ('test-family-02', 'Adel household'),
  ('test-family-03', 'Ali household'),
  ('test-family-04', 'Fathy household')
)
AND NOT EXISTS (SELECT 1 FROM family_member WHERE family_id = family.id);
