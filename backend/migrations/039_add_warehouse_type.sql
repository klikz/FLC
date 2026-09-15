ALTER TABLE warehouses
ADD COLUMN IF NOT EXISTS warehouse_type TEXT NOT NULL DEFAULT 'tashqi';

UPDATE warehouses
SET warehouse_type = 'tashqi'
WHERE warehouse_type IS NULL OR warehouse_type = '';

ALTER TABLE warehouses
DROP CONSTRAINT IF EXISTS warehouses_type_check;

ALTER TABLE warehouses
ADD CONSTRAINT warehouses_type_check
    CHECK (warehouse_type IN ('tashqi', 'ichki'));
