ALTER TABLE family_request ADD COLUMN quantity REAL NOT NULL DEFAULT 1 CHECK (quantity > 0 AND quantity <= 999999);
ALTER TABLE family_request ADD COLUMN unit TEXT NOT NULL DEFAULT 'piece' CHECK (unit IN ('piece', 'kg', 'g', 'liter', 'ml', 'pack', 'tray', 'box', 'bottle', 'bag'));
