-- Tamojenniy deklarant: transferga alohida agent va summa (USD/CNY)
ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS declarant_agent_id BIGINT REFERENCES agents(id),
    ADD COLUMN IF NOT EXISTS declarant_amount_usd DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS declarant_amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0;

-- Bitta transferga bir nechta agent (yo'lkira agenti + deklarant) transfer_charge yozuvi ega bo'lishi mumkin
DROP INDEX IF EXISTS agent_ledger_entries_transfer_charge_uidx;
CREATE UNIQUE INDEX IF NOT EXISTS agent_ledger_entries_transfer_charge_agent_uidx
    ON agent_ledger_entries (warehouse_transfer_id, agent_id, entry_type)
    WHERE warehouse_transfer_id IS NOT NULL AND entry_type = 'transfer_charge';
