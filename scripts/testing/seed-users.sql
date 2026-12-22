-- LOCAL TEST DATA ONLY. Does not create OAuth accounts or sessions.
-- Re-running preserves existing records, including changes made through the UI.
WITH fixtures(id, name, email, app_role, is_active) AS (
  VALUES
  ('test-user-01', 'Eslam Heikal', 'user01@seed.example.test', 'admin', 1),
  ('test-user-02', 'Mariam Hassan', 'user02@seed.example.test', 'user', 1),
  ('test-user-03', 'Ahmed Samir', 'user03@seed.example.test', 'user', 1),
  ('test-user-04', 'Nour Adel', 'user04@seed.example.test', 'admin', 1),
  ('test-user-05', 'Omar Khaled', 'user05@seed.example.test', 'user', 0),
  ('test-user-06', 'Salma Tarek', 'user06@seed.example.test', 'user', 1),
  ('test-user-07', 'Youssef Ali', 'user07@seed.example.test', 'user', 1),
  ('test-user-08', 'Hana Mahmoud', 'user08@seed.example.test', 'user', 1),
  ('test-user-09', 'Karim Nabil', 'user09@seed.example.test', 'user', 0),
  ('test-user-10', 'Dina Fathy', 'user10@seed.example.test', 'admin', 1),
  ('test-user-11', 'Mahmoud Hany', 'user11@seed.example.test', 'user', 1),
  ('test-user-12', 'Aya Mostafa', 'user12@seed.example.test', 'user', 1),
  ('test-user-13', 'Hassan Said', 'user13@seed.example.test', 'user', 1),
  ('test-user-14', 'Reem Ashraf', 'user14@seed.example.test', 'user', 1),
  ('test-user-15', 'Mostafa Wael', 'user15@seed.example.test', 'user', 0),
  ('test-user-16', 'Nada Sherif', 'user16@seed.example.test', 'user', 1),
  ('test-user-17', 'Amr Ibrahim', 'user17@seed.example.test', 'user', 1),
  ('test-user-18', 'Farah Hamdy', 'user18@seed.example.test', 'user', 1),
  ('test-user-19', 'Ziad Emad', 'user19@seed.example.test', 'user', 0),
  ('test-user-20', 'Laila Magdy', 'user20@seed.example.test', 'user', 1)
)
INSERT INTO "user" (id, name, email, email_verified, app_role, is_active, created_at, updated_at)
SELECT id, name, email, 1, app_role, is_active, unixepoch() * 1000, unixepoch() * 1000
FROM fixtures WHERE true
ON CONFLICT DO NOTHING;

-- Four families with one responsible and two members each. Remaining users have no family.
INSERT INTO family (id, name) VALUES
  ('test-family-01', 'Hassan household'),
  ('test-family-02', 'Adel household'),
  ('test-family-03', 'Ali household'),
  ('test-family-04', 'Fathy household')
ON CONFLICT DO NOTHING;

WITH memberships(user_id, family_id, role) AS (
  VALUES
  ('test-user-01', 'test-family-01', 'responsible'),
  ('test-user-02', 'test-family-01', 'member'),
  ('test-user-03', 'test-family-01', 'member'),
  ('test-user-04', 'test-family-02', 'responsible'),
  ('test-user-05', 'test-family-02', 'member'),
  ('test-user-06', 'test-family-02', 'member'),
  ('test-user-07', 'test-family-03', 'responsible'),
  ('test-user-08', 'test-family-03', 'member'),
  ('test-user-09', 'test-family-03', 'member'),
  ('test-user-10', 'test-family-04', 'responsible'),
  ('test-user-11', 'test-family-04', 'member'),
  ('test-user-12', 'test-family-04', 'member')
)
INSERT INTO family_member (id, family_id, user_id, role)
SELECT 'test-membership-' || substr(m.user_id, -2), m.family_id, m.user_id, m.role
FROM memberships m
JOIN "user" u ON u.id = m.user_id
  AND u.email = 'user' || substr(m.user_id, -2) || '@seed.example.test'
JOIN family f ON f.id = m.family_id
  AND f.name = CASE m.family_id
    WHEN 'test-family-01' THEN 'Hassan household'
    WHEN 'test-family-02' THEN 'Adel household'
    WHEN 'test-family-03' THEN 'Ali household'
    WHEN 'test-family-04' THEN 'Fathy household'
  END
WHERE true
ON CONFLICT DO NOTHING;
