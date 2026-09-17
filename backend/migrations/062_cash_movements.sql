-- Moliya: cash movements + agent ledger settlement (agent_payment)

ALTER TABLE agent_ledger_entries
    DROP CONSTRAINT IF EXISTS agent_ledger_entries_type_check;

ALTER TABLE agent_ledger_entries
    DROP CONSTRAINT IF EXISTS agent_ledger_entries_entry_type_check;

ALTER TABLE agent_ledger_entries
    ADD CONSTRAINT agent_ledger_entries_entry_type_check
    CHECK (entry_type IN (
        'tracking_charge',
        'warehouse_exception_charge',
        'transfer_charge',
        'agent_payment'
    ));

CREATE TABLE IF NOT EXISTS cash_movements (
    id BIGSERIAL PRIMARY KEY,
    direction TEXT NOT NULL,
    amount_usd DOUBLE PRECISION NOT NULL,
    usd_cny_rate DOUBLE PRECISION NOT NULL,
    amount_cny DOUBLE PRECISION NOT NULL,
    receiver_id BIGINT REFERENCES receivers(id),
    agent_id BIGINT REFERENCES agents(id),
    zayavka_id BIGINT REFERENCES zayavkas(id) ON DELETE SET NULL,
    tracking_id BIGINT REFERENCES trackings(id) ON DELETE SET NULL,
    warehouse_transfer_id BIGINT REFERENCES warehouse_transfers(id) ON DELETE SET NULL,
    agent_ledger_entry_id BIGINT REFERENCES agent_ledger_entries(id) ON DELETE SET NULL,
    comment TEXT,
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    voided_at TIMESTAMPTZ,
    voided_by BIGINT REFERENCES users(id),
    CONSTRAINT cash_movements_direction_check
        CHECK (direction IN ('in', 'out')),
    CONSTRAINT cash_movements_amount_usd_check
        CHECK (amount_usd > 0),
    CONSTRAINT cash_movements_amount_cny_check
        CHECK (amount_cny >= 0),
    CONSTRAINT cash_movements_rate_check
        CHECK (usd_cny_rate > 0),
    CONSTRAINT cash_movements_in_receiver_check
        CHECK (
            (direction = 'in' AND receiver_id IS NOT NULL AND agent_id IS NULL AND agent_ledger_entry_id IS NULL)
            OR
            (direction = 'out' AND agent_id IS NOT NULL AND receiver_id IS NULL)
        )
);

CREATE INDEX IF NOT EXISTS cash_movements_created_idx
    ON cash_movements (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS cash_movements_receiver_created_idx
    ON cash_movements (receiver_id, created_at DESC)
    WHERE receiver_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS cash_movements_agent_created_idx
    ON cash_movements (agent_id, created_at DESC)
    WHERE agent_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS cash_movements_active_idx
    ON cash_movements (created_at DESC, id DESC)
    WHERE voided_at IS NULL;

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/cash-movements', 'Moliya harakatlarini ko''rish va yaratish', FALSE),
    ('/api/cash-movements/summary', 'Moliya qoldig''ini ko''rish', FALSE),
    ('/api/cash-movements/:id/void', 'Moliya harakatini bekor qilish', FALSE)
ON CONFLICT (route) DO UPDATE SET comment = EXCLUDED.comment;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route IN (
      '/api/cash-movements',
      '/api/cash-movements/summary',
      '/api/cash-movements/:id/void'
  )
ON CONFLICT (user_id, route_id) DO NOTHING;
