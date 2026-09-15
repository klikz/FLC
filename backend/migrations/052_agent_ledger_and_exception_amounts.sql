ALTER TABLE warehouse_exceptions
    ADD COLUMN IF NOT EXISTS amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS agent_id BIGINT REFERENCES agents(id);

UPDATE warehouse_transfers wt
SET agent_id = a.id
FROM agents a
WHERE wt.agent_id IS NULL
  AND LOWER(btrim(wt.driver_name)) = LOWER(btrim(a.name))
  AND a.agent_type = 'transfer'
  AND a.deleted_at IS NULL;

ALTER TABLE warehouse_exceptions
    DROP CONSTRAINT IF EXISTS warehouse_exceptions_amount_cny_nonnegative_check;

ALTER TABLE warehouse_exceptions
    ADD CONSTRAINT warehouse_exceptions_amount_cny_nonnegative_check
    CHECK (amount_cny >= 0);

CREATE TABLE IF NOT EXISTS agent_ledger_entries (
    id BIGSERIAL PRIMARY KEY,
    agent_id BIGINT NOT NULL REFERENCES agents(id),
    entry_type TEXT NOT NULL,
    direction TEXT NOT NULL,
    amount_cny DOUBLE PRECISION NOT NULL,
    tracking_id BIGINT REFERENCES trackings(id) ON DELETE SET NULL,
    warehouse_exception_id BIGINT REFERENCES warehouse_exceptions(id) ON DELETE SET NULL,
    warehouse_transfer_id BIGINT REFERENCES warehouse_transfers(id) ON DELETE SET NULL,
    zayavka_id BIGINT REFERENCES zayavkas(id) ON DELETE SET NULL,
    comment TEXT,
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT agent_ledger_entries_type_check
        CHECK (entry_type IN ('tracking_charge', 'warehouse_exception_charge')),
    CONSTRAINT agent_ledger_entries_direction_check
        CHECK (direction IN ('plus', 'minus')),
    CONSTRAINT agent_ledger_entries_amount_check
        CHECK (amount_cny >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS agent_ledger_tracking_charge_uidx
    ON agent_ledger_entries (tracking_id, entry_type)
    WHERE tracking_id IS NOT NULL AND entry_type = 'tracking_charge';

CREATE UNIQUE INDEX IF NOT EXISTS agent_ledger_exception_charge_uidx
    ON agent_ledger_entries (warehouse_exception_id, entry_type)
    WHERE warehouse_exception_id IS NOT NULL AND entry_type = 'warehouse_exception_charge';

CREATE INDEX IF NOT EXISTS agent_ledger_agent_created_idx
    ON agent_ledger_entries (agent_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS agent_ledger_type_created_idx
    ON agent_ledger_entries (entry_type, created_at DESC, id DESC);

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/reports/agents', 'Agent hisobotini ko''rish', FALSE)
ON CONFLICT (route) DO UPDATE SET comment = EXCLUDED.comment;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route = '/api/reports/agents'
ON CONFLICT (user_id, route_id) DO NOTHING;
