ALTER TABLE warehouse_balance_items
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'omborda';

ALTER TABLE warehouse_balance_items
DROP CONSTRAINT IF EXISTS warehouse_balance_items_status_check;

ALTER TABLE warehouse_balance_items
ADD CONSTRAINT warehouse_balance_items_status_check
    CHECK (status IN ('omborda', 'chiqarilgan'));

UPDATE warehouse_balance_items
SET status = 'omborda'
WHERE status IS NULL OR status = '';
