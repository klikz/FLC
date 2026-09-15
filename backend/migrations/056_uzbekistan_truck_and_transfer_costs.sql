-- Uzbekistan truck defaults + transfer pricing + cargo cost aggregates.

CREATE TABLE IF NOT EXISTS uzbekistan_truck_settings (
    id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    max_weight_kg DOUBLE PRECISION NOT NULL DEFAULT 20000,
    max_volume_m3 DOUBLE PRECISION NOT NULL DEFAULT 80,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uzbekistan_truck_settings_weight_positive_check CHECK (max_weight_kg > 0),
    CONSTRAINT uzbekistan_truck_settings_volume_positive_check CHECK (max_volume_m3 > 0)
);

INSERT INTO uzbekistan_truck_settings (id, max_weight_kg, max_volume_m3)
VALUES (1, 20000, 80)
ON CONFLICT (id) DO NOTHING;

-- Product running totals (aggregate)
ALTER TABLE zayavka_cargo_items
    ADD COLUMN IF NOT EXISTS total_cost_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE zayavka_cargo_items
    ADD COLUMN IF NOT EXISTS total_cost_cny DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE zayavka_cargo_items
    ADD COLUMN IF NOT EXISTS avg_unit_cost_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

-- Transfer header snapshot
ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS truck_profile TEXT NOT NULL DEFAULT 'uzb';

ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS max_weight_kg DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS max_volume_m3 DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS amount_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS extra_costs_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS usd_cny_rate DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS extra_costs_cny DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE warehouse_transfers
    DROP CONSTRAINT IF EXISTS warehouse_transfers_truck_profile_check;

ALTER TABLE warehouse_transfers
    ADD CONSTRAINT warehouse_transfers_truck_profile_check
    CHECK (truck_profile IN ('uzb', 'china'));

-- Transfer line amounts
ALTER TABLE warehouse_transfer_lines
    ADD COLUMN IF NOT EXISTS amount_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE warehouse_transfer_lines
    ADD COLUMN IF NOT EXISTS usd_cny_rate DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE warehouse_transfer_lines
    ADD COLUMN IF NOT EXISTS amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0;

-- Detailed cost history link to transfer
ALTER TABLE cargo_unit_costs
    ADD COLUMN IF NOT EXISTS warehouse_transfer_id BIGINT REFERENCES warehouse_transfers(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS cargo_unit_costs_transfer_idx
    ON cargo_unit_costs (warehouse_transfer_id);

-- Agent ledger: allow transfer_charge
-- 052 named the check agent_ledger_entries_type_check; drop both names for safety.
ALTER TABLE agent_ledger_entries
    DROP CONSTRAINT IF EXISTS agent_ledger_entries_type_check;
ALTER TABLE agent_ledger_entries
    DROP CONSTRAINT IF EXISTS agent_ledger_entries_entry_type_check;

ALTER TABLE agent_ledger_entries
    ADD CONSTRAINT agent_ledger_entries_entry_type_check
    CHECK (entry_type IN ('tracking_charge', 'warehouse_exception_charge', 'transfer_charge'));

CREATE UNIQUE INDEX IF NOT EXISTS agent_ledger_entries_transfer_charge_uidx
    ON agent_ledger_entries (warehouse_transfer_id, entry_type)
    WHERE warehouse_transfer_id IS NOT NULL AND entry_type = 'transfer_charge';

-- Backfill cargo totals from existing unit cost history
UPDATE zayavka_cargo_items c
SET total_cost_usd = COALESCE(s.sum_usd, 0),
    total_cost_cny = COALESCE(s.sum_cny, 0),
    avg_unit_cost_usd = CASE
        WHEN COALESCE(s.sum_qty, 0) > 0 THEN ROUND((COALESCE(s.sum_usd, 0) / s.sum_qty)::numeric, 4)
        ELSE 0
    END
FROM (
    SELECT cargo_item_id,
           SUM(amount_usd) AS sum_usd,
           SUM(amount_cny) AS sum_cny,
           SUM(shipped_quantity) AS sum_qty
    FROM cargo_unit_costs
    GROUP BY cargo_item_id
) s
WHERE c.id = s.cargo_item_id;

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/uzbekistan-truck-settings', 'Uzb yuk mashinasi sig''imini ko''rish va yangilash', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.deleted_at IS NULL
  AND r.route = '/api/uzbekistan-truck-settings'
ON CONFLICT (user_id, route_id) DO NOTHING;
