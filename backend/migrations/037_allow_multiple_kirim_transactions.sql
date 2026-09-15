ALTER TABLE warehouse_kirim_transactions
DROP CONSTRAINT IF EXISTS warehouse_kirim_transactions_kirim_item_id_key;

CREATE INDEX IF NOT EXISTS warehouse_kirim_transactions_kirim_item_idx
    ON warehouse_kirim_transactions (kirim_item_id);
