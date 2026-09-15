ALTER TABLE tracking_cargo_items
ADD COLUMN IF NOT EXISTS shipped_quantity DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS load_status TEXT NOT NULL DEFAULT 'loaded';

UPDATE tracking_cargo_items tci
SET shipped_quantity = c.quantity,
    load_status = CASE
        WHEN c.quantity <= 0 THEN 'not_loaded'
        ELSE 'loaded'
    END
FROM zayavka_cargo_items c
WHERE c.id = tci.cargo_item_id
  AND tci.shipped_quantity IS NULL;

ALTER TABLE tracking_cargo_items
ALTER COLUMN shipped_quantity SET NOT NULL;

ALTER TABLE tracking_cargo_items
DROP CONSTRAINT IF EXISTS tracking_cargo_items_load_status_check;

ALTER TABLE tracking_cargo_items
ADD CONSTRAINT tracking_cargo_items_load_status_check
    CHECK (load_status IN ('loaded', 'partial', 'not_loaded'));
