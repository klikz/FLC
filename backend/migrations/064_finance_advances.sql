-- Moliya advances: movement kinds + ledger soft-void

ALTER TABLE agent_ledger_entries
    ADD COLUMN IF NOT EXISTS voided_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS voided_by BIGINT REFERENCES users(id);

ALTER TABLE cash_movements
    ADD COLUMN IF NOT EXISTS kind TEXT,
    ADD COLUMN IF NOT EXISTS parent_movement_id BIGINT REFERENCES cash_movements(id) ON DELETE SET NULL;

UPDATE cash_movements
SET kind = CASE
    WHEN direction = 'in' THEN 'receiver_in'
    WHEN direction = 'out' THEN 'agent_payment_out'
    ELSE kind
END
WHERE kind IS NULL;

ALTER TABLE cash_movements
    ALTER COLUMN kind SET NOT NULL;

ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_in_receiver_check;

ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_kind_check;

ALTER TABLE cash_movements
    ADD CONSTRAINT cash_movements_kind_check
    CHECK (kind IN (
        'receiver_in',
        'receiver_advance_in',
        'agent_advance_grant',
        'agent_payment_out',
        'agent_advance_apply',
        'receiver_advance_apply'
    ));

ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_kind_party_check;

ALTER TABLE cash_movements
    ADD CONSTRAINT cash_movements_kind_party_check
    CHECK (
        (kind IN ('receiver_in', 'receiver_advance_in', 'receiver_advance_apply')
            AND receiver_id IS NOT NULL AND agent_id IS NULL)
        OR
        (kind IN ('agent_advance_grant', 'agent_payment_out', 'agent_advance_apply')
            AND agent_id IS NOT NULL AND receiver_id IS NULL)
    );

-- Keep direction in sync with kind for legacy filters
UPDATE cash_movements
SET direction = CASE
    WHEN kind IN ('receiver_in', 'receiver_advance_in') THEN 'in'
    WHEN kind IN ('agent_advance_grant', 'agent_payment_out') THEN 'out'
    WHEN kind IN ('agent_advance_apply', 'receiver_advance_apply') THEN 'out'
    ELSE direction
END;

CREATE INDEX IF NOT EXISTS cash_movements_kind_created_idx
    ON cash_movements (kind, created_at DESC, id DESC)
    WHERE voided_at IS NULL;

CREATE INDEX IF NOT EXISTS cash_movements_tracking_kind_idx
    ON cash_movements (tracking_id, kind)
    WHERE tracking_id IS NOT NULL AND voided_at IS NULL;

CREATE INDEX IF NOT EXISTS agent_ledger_active_idx
    ON agent_ledger_entries (agent_id, created_at DESC, id DESC)
    WHERE voided_at IS NULL;

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/cash-movements/payable', 'Moliya agent to''lanishi kerak bo''lgan yozuvlar', FALSE)
ON CONFLICT (route) DO UPDATE SET comment = EXCLUDED.comment;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route = '/api/cash-movements/payable'
ON CONFLICT (user_id, route_id) DO NOTHING;
