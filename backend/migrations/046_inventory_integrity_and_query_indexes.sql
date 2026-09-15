-- Multiple partial shipments may reference the same cargo item.
ALTER TABLE tracking_cargo_items
DROP CONSTRAINT IF EXISTS tracking_cargo_items_cargo_item_id_key;

-- Inventory history must prevent deletion of its authoritative parents instead
-- of disappearing through cascades.
ALTER TABLE tracking_cargo_items
DROP CONSTRAINT IF EXISTS tracking_cargo_items_cargo_item_id_fkey;
ALTER TABLE tracking_cargo_items
ADD CONSTRAINT tracking_cargo_items_cargo_item_id_fkey
FOREIGN KEY (cargo_item_id) REFERENCES zayavka_cargo_items(id) ON DELETE RESTRICT;

ALTER TABLE warehouse_kirim_items
DROP CONSTRAINT IF EXISTS warehouse_kirim_items_cargo_item_id_fkey;
ALTER TABLE warehouse_kirim_items
ADD CONSTRAINT warehouse_kirim_items_cargo_item_id_fkey
FOREIGN KEY (cargo_item_id) REFERENCES zayavka_cargo_items(id) ON DELETE RESTRICT;

ALTER TABLE warehouse_kirim_items
DROP CONSTRAINT IF EXISTS warehouse_kirim_items_tracking_id_fkey;
ALTER TABLE warehouse_kirim_items
ADD CONSTRAINT warehouse_kirim_items_tracking_id_fkey
FOREIGN KEY (tracking_id) REFERENCES trackings(id) ON DELETE RESTRICT;

ALTER TABLE warehouse_balance_items
DROP CONSTRAINT IF EXISTS warehouse_balance_items_cargo_item_id_fkey;
ALTER TABLE warehouse_balance_items
ADD CONSTRAINT warehouse_balance_items_cargo_item_id_fkey
FOREIGN KEY (cargo_item_id) REFERENCES zayavka_cargo_items(id) ON DELETE RESTRICT;

ALTER TABLE warehouse_balance_items
DROP CONSTRAINT IF EXISTS warehouse_balance_items_kirim_item_id_fkey;
ALTER TABLE warehouse_balance_items
ADD CONSTRAINT warehouse_balance_items_kirim_item_id_fkey
FOREIGN KEY (kirim_item_id) REFERENCES warehouse_kirim_items(id) ON DELETE RESTRICT;

-- NOT VALID protects existing deployments from being blocked by legacy rows,
-- while enforcing the invariants for every new or updated row.
ALTER TABLE tracking_cargo_items
ADD CONSTRAINT tracking_cargo_items_shipped_nonnegative_check
CHECK (shipped_quantity >= 0) NOT VALID;

ALTER TABLE warehouse_kirim_items
ADD CONSTRAINT warehouse_kirim_items_quantities_nonnegative_check
CHECK (
    planned_quantity >= 0
    AND shipped_quantity >= 0
    AND accepted_quantity >= 0
    AND rejected_quantity >= 0
) NOT VALID;
ALTER TABLE warehouse_kirim_items
ADD CONSTRAINT warehouse_kirim_items_accounting_check
CHECK (accepted_quantity + rejected_quantity <= shipped_quantity) NOT VALID;

ALTER TABLE warehouse_balance_items
ADD CONSTRAINT warehouse_balance_items_quantity_nonnegative_check
CHECK (quantity >= 0) NOT VALID;

ALTER TABLE warehouse_grn_lines
ADD CONSTRAINT warehouse_grn_lines_quantities_nonnegative_check
CHECK (
    planned_quantity >= 0
    AND shipped_quantity >= 0
    AND received_quantity >= 0
    AND accepted_quantity >= 0
    AND rejected_quantity >= 0
) NOT VALID;
ALTER TABLE warehouse_grn_lines
ADD CONSTRAINT warehouse_grn_lines_accounting_check
CHECK (accepted_quantity + rejected_quantity = received_quantity) NOT VALID;

ALTER TABLE warehouse_exceptions
ADD CONSTRAINT warehouse_exceptions_quantity_positive_check
CHECK (quantity > 0) NOT VALID;

ALTER TABLE warehouse_transfer_lines
ADD CONSTRAINT warehouse_transfer_lines_quantities_nonnegative_check
CHECK (
    received_quantity >= 0
    AND accepted_quantity >= 0
    AND rejected_quantity >= 0
) NOT VALID;
ALTER TABLE warehouse_transfer_lines
ADD CONSTRAINT warehouse_transfer_lines_accounting_check
CHECK (
    accepted_quantity + rejected_quantity = received_quantity
    AND received_quantity <= shipped_quantity
) NOT VALID;

ALTER TABLE warehouse_gdn_lines
ADD CONSTRAINT warehouse_gdn_lines_available_nonnegative_check
CHECK (
    available_quantity >= 0
    AND dispatched_quantity <= available_quantity
) NOT VALID;

ALTER TABLE warehouse_chiqim_transactions
ADD CONSTRAINT warehouse_chiqim_transactions_quantities_nonnegative_check
CHECK (
    available_quantity >= 0
    AND dispatched_quantity > 0
    AND balance_after >= 0
) NOT VALID;

-- Migration 040 removed this index while extending load rules. Restore the
-- one-active-status-per-rule invariant after all rules are present.
CREATE UNIQUE INDEX IF NOT EXISTS zayavka_statuses_load_rule_active_uidx
    ON zayavka_statuses (load_rule)
    WHERE load_rule IS NOT NULL AND deleted_at IS NULL;

-- Hot lookup and join columns used by inventory, tracking, and detail queries.
CREATE INDEX IF NOT EXISTS tracking_cargo_items_cargo_tracking_idx
    ON tracking_cargo_items (cargo_item_id, tracking_id);
CREATE INDEX IF NOT EXISTS trackings_zayavka_warehouse_idx
    ON trackings (zayavka_id, warehouse_id, id DESC);
CREATE INDEX IF NOT EXISTS zayavka_cargo_items_zayavka_sort_idx
    ON zayavka_cargo_items (zayavka_id, sort_order, id);
CREATE INDEX IF NOT EXISTS warehouse_kirim_items_tracking_idx
    ON warehouse_kirim_items (tracking_id);
CREATE INDEX IF NOT EXISTS warehouse_balance_items_tracking_idx
    ON warehouse_balance_items (tracking_id);
CREATE INDEX IF NOT EXISTS warehouse_balance_items_zayavka_status_idx
    ON warehouse_balance_items (zayavka_id, status);
CREATE INDEX IF NOT EXISTS warehouse_exceptions_zayavka_status_idx
    ON warehouse_exceptions (zayavka_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS warehouse_exceptions_cargo_warehouse_status_idx
    ON warehouse_exceptions (cargo_item_id, warehouse_id, status);
CREATE INDEX IF NOT EXISTS warehouse_grn_lines_cargo_idx
    ON warehouse_grn_lines (cargo_item_id);
CREATE INDEX IF NOT EXISTS warehouse_transfer_lines_transfer_idx
    ON warehouse_transfer_lines (transfer_id, id);
CREATE INDEX IF NOT EXISTS warehouse_transfer_lines_cargo_idx
    ON warehouse_transfer_lines (cargo_item_id);
CREATE INDEX IF NOT EXISTS warehouse_transfer_lines_balance_open_idx
    ON warehouse_transfer_lines (balance_item_id)
    WHERE is_complete = FALSE;
