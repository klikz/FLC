-- Triple cost dual currency: agent amounts + warehouse_extra_charge; no convert

ALTER TABLE trackings
    ADD COLUMN IF NOT EXISTS agent_amount_usd DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS agent_amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS agent_currency TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS agent_amount_usd DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS agent_amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS agent_currency TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE trackings
    DROP CONSTRAINT IF EXISTS trackings_agent_currency_check;
ALTER TABLE trackings
    ADD CONSTRAINT trackings_agent_currency_check
    CHECK (agent_currency IN ('USD', 'CNY'));

ALTER TABLE warehouse_transfers
    DROP CONSTRAINT IF EXISTS warehouse_transfers_agent_currency_check;
ALTER TABLE warehouse_transfers
    ADD CONSTRAINT warehouse_transfers_agent_currency_check
    CHECK (agent_currency IN ('USD', 'CNY'));

ALTER TABLE warehouse_ledger_entries
    DROP CONSTRAINT IF EXISTS warehouse_ledger_entries_type_check;
ALTER TABLE warehouse_ledger_entries
    ADD CONSTRAINT warehouse_ledger_entries_type_check
    CHECK (entry_type IN (
        'warehouse_tracking_charge',
        'warehouse_transfer_charge',
        'warehouse_extra_charge',
        'warehouse_payment'
    ));

CREATE UNIQUE INDEX IF NOT EXISTS warehouse_ledger_tracking_extra_uidx
    ON warehouse_ledger_entries (tracking_id, entry_type)
    WHERE tracking_id IS NOT NULL AND entry_type = 'warehouse_extra_charge' AND voided_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS warehouse_ledger_transfer_extra_uidx
    ON warehouse_ledger_entries (warehouse_transfer_id, entry_type)
    WHERE warehouse_transfer_id IS NOT NULL AND entry_type = 'warehouse_extra_charge' AND voided_at IS NULL;
