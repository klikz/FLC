-- Ichki ombordan chiqim: mashina ma'lumotlari va mijoz (receiver) GDN ga yoziladi.

ALTER TABLE warehouse_gdn
    ADD COLUMN IF NOT EXISTS receiver_id BIGINT REFERENCES receivers(id),
    ADD COLUMN IF NOT EXISTS car_number TEXT,
    ADD COLUMN IF NOT EXISTS driver_name TEXT,
    ADD COLUMN IF NOT EXISTS driver_phone TEXT;

ALTER TABLE warehouse_chiqim_transactions
    ADD COLUMN IF NOT EXISTS gdn_id BIGINT REFERENCES warehouse_gdn(id),
    ADD COLUMN IF NOT EXISTS receiver_id BIGINT,
    ADD COLUMN IF NOT EXISTS dispatch_car_number TEXT,
    ADD COLUMN IF NOT EXISTS driver_name TEXT,
    ADD COLUMN IF NOT EXISTS driver_phone TEXT;

UPDATE warehouse_chiqim_transactions t
SET gdn_id = l.gdn_id
FROM warehouse_gdn_lines l
WHERE l.id = t.gdn_line_id
  AND t.gdn_id IS NULL;

CREATE INDEX IF NOT EXISTS warehouse_chiqim_transactions_receiver_idx
    ON warehouse_chiqim_transactions (receiver_id)
    WHERE receiver_id IS NOT NULL;
