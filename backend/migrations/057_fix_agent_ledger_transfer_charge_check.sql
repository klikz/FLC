-- 056 dropped agent_ledger_entries_entry_type_check, but 052 created
-- agent_ledger_entries_type_check — old check still blocked transfer_charge.

ALTER TABLE agent_ledger_entries
    DROP CONSTRAINT IF EXISTS agent_ledger_entries_type_check;

ALTER TABLE agent_ledger_entries
    DROP CONSTRAINT IF EXISTS agent_ledger_entries_entry_type_check;

ALTER TABLE agent_ledger_entries
    ADD CONSTRAINT agent_ledger_entries_entry_type_check
    CHECK (entry_type IN ('tracking_charge', 'warehouse_exception_charge', 'transfer_charge'));
