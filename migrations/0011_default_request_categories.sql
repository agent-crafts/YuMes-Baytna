WITH defaults(name) AS (VALUES ('بقالة'), ('عطارة'), ('خضار وفاكهة'), ('لحوم ودواجن'), ('أسماك'), ('ألبان'), ('مخبوزات'), ('منظفات'), ('صيدلية'), ('أخرى'))
INSERT OR IGNORE INTO request_category (id, family_id, name)
SELECT lower(hex(randomblob(16))), family.id, defaults.name FROM family CROSS JOIN defaults;

CREATE TRIGGER family_default_request_categories AFTER INSERT ON family
BEGIN
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'بقالة');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'عطارة');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'خضار وفاكهة');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'لحوم ودواجن');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'أسماك');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'ألبان');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'مخبوزات');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'منظفات');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'صيدلية');
  INSERT INTO request_category (id, family_id, name) VALUES (lower(hex(randomblob(16))), NEW.id, 'أخرى');
END;
