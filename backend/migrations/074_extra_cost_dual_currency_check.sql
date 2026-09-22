-- Dual currency: allow CNY-only extra cost rows (amount_usd may be 0)

ALTER TABLE tracking_extra_cost_entries
    DROP CONSTRAINT IF EXISTS tracking_extra_cost_entries_amount_usd_positive_check;

ALTER TABLE tracking_extra_cost_entries
    DROP CONSTRAINT IF EXISTS tracking_extra_cost_entries_amount_check;

ALTER TABLE tracking_extra_cost_entries
    ADD CONSTRAINT tracking_extra_cost_entries_amount_check
    CHECK (
        amount_usd >= 0
        AND amount_cny >= 0
        AND (amount_usd > 0 OR amount_cny > 0)
    );

ALTER TABLE warehouse_transfer_extra_cost_entries
    DROP CONSTRAINT IF EXISTS warehouse_transfer_extra_cost_entries_amount_usd_positive_check;

ALTER TABLE warehouse_transfer_extra_cost_entries
    DROP CONSTRAINT IF EXISTS warehouse_transfer_extra_cost_entries_amount_check;

ALTER TABLE warehouse_transfer_extra_cost_entries
    ADD CONSTRAINT warehouse_transfer_extra_cost_entries_amount_check
    CHECK (
        amount_usd >= 0
        AND amount_cny >= 0
        AND (amount_usd > 0 OR amount_cny > 0)
    );
