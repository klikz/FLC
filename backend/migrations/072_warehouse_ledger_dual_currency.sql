-- Dual currency tag + warehouse ledger (agentdan mustaqil) + warehouse_payment_out

-- currency on money tables
ALTER TABLE cash_movements
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD',
    ADD COLUMN IF NOT EXISTS warehouse_id BIGINT REFERENCES warehouses(id),
    ADD COLUMN IF NOT EXISTS warehouse_ledger_entry_id BIGINT;

ALTER TABLE agent_ledger_entries
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE trackings
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE tracking_cargo_items
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE warehouse_transfer_lines
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE warehouse_exceptions
    ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';

UPDATE cash_movements SET currency = 'USD' WHERE currency IS NULL OR btrim(currency) = '';
UPDATE agent_ledger_entries SET currency = 'USD' WHERE currency IS NULL OR btrim(currency) = '';

ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_currency_check;
ALTER TABLE cash_movements
    ADD CONSTRAINT cash_movements_currency_check
    CHECK (currency IN ('USD', 'CNY'));

ALTER TABLE agent_ledger_entries
    DROP CONSTRAINT IF EXISTS agent_ledger_entries_currency_check;
ALTER TABLE agent_ledger_entries
    ADD CONSTRAINT agent_ledger_entries_currency_check
    CHECK (currency IN ('USD', 'CNY'));

-- Allow pure-CNY rows (amount_usd = 0) and optional FX rate when no convert.
ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_amount_usd_check;
ALTER TABLE cash_movements
    ADD CONSTRAINT cash_movements_amount_usd_check
    CHECK (amount_usd >= 0);

ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_rate_check;
ALTER TABLE cash_movements
    ADD CONSTRAINT cash_movements_rate_check
    CHECK (usd_cny_rate >= 0);

ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_amount_currency_check;
ALTER TABLE cash_movements
    ADD CONSTRAINT cash_movements_amount_currency_check
    CHECK (
        (currency = 'USD' AND amount_usd > 0)
        OR (currency = 'CNY' AND amount_cny > 0)
    );

CREATE TABLE IF NOT EXISTS warehouse_ledger_entries (
    id BIGSERIAL PRIMARY KEY,
    warehouse_id BIGINT NOT NULL REFERENCES warehouses(id),
    entry_type TEXT NOT NULL,
    direction TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    amount_usd DOUBLE PRECISION NOT NULL DEFAULT 0,
    usd_cny_rate DOUBLE PRECISION NOT NULL DEFAULT 0,
    amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0,
    tracking_id BIGINT REFERENCES trackings(id) ON DELETE SET NULL,
    warehouse_transfer_id BIGINT REFERENCES warehouse_transfers(id) ON DELETE SET NULL,
    zayavka_id BIGINT REFERENCES zayavkas(id) ON DELETE SET NULL,
    comment TEXT,
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    voided_at TIMESTAMPTZ,
    voided_by BIGINT REFERENCES users(id),
    CONSTRAINT warehouse_ledger_entries_type_check
        CHECK (entry_type IN (
            'warehouse_tracking_charge',
            'warehouse_transfer_charge',
            'warehouse_payment'
        )),
    CONSTRAINT warehouse_ledger_entries_direction_check
        CHECK (direction IN ('plus', 'minus')),
    CONSTRAINT warehouse_ledger_entries_currency_check
        CHECK (currency IN ('USD', 'CNY')),
    CONSTRAINT warehouse_ledger_entries_amount_check
        CHECK (
            (currency = 'USD' AND amount_usd > 0)
            OR (currency = 'CNY' AND amount_cny > 0)
        )
);

CREATE UNIQUE INDEX IF NOT EXISTS warehouse_ledger_tracking_charge_uidx
    ON warehouse_ledger_entries (tracking_id, entry_type)
    WHERE tracking_id IS NOT NULL AND entry_type = 'warehouse_tracking_charge' AND voided_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS warehouse_ledger_transfer_charge_uidx
    ON warehouse_ledger_entries (warehouse_transfer_id, entry_type)
    WHERE warehouse_transfer_id IS NOT NULL AND entry_type = 'warehouse_transfer_charge' AND voided_at IS NULL;

CREATE INDEX IF NOT EXISTS warehouse_ledger_warehouse_created_idx
    ON warehouse_ledger_entries (warehouse_id, created_at DESC, id DESC)
    WHERE voided_at IS NULL;

ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_warehouse_ledger_fk;
ALTER TABLE cash_movements
    ADD CONSTRAINT cash_movements_warehouse_ledger_fk
    FOREIGN KEY (warehouse_ledger_entry_id) REFERENCES warehouse_ledger_entries(id) ON DELETE SET NULL;

ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_kind_check;
ALTER TABLE cash_movements
    ADD CONSTRAINT cash_movements_kind_check
    CHECK (kind IN (
        'receiver_in',
        'receiver_advance_in',
        'receiver_tracking_in',
        'agent_advance_grant',
        'agent_payment_out',
        'agent_advance_apply',
        'receiver_advance_apply',
        'warehouse_payment_out'
    ));

ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_kind_party_check;
ALTER TABLE cash_movements
    ADD CONSTRAINT cash_movements_kind_party_check
    CHECK (
        (kind IN ('receiver_in', 'receiver_advance_in')
            AND receiver_id IS NOT NULL AND agent_id IS NULL AND warehouse_id IS NULL)
        OR
        (kind = 'receiver_tracking_in'
            AND receiver_id IS NOT NULL AND agent_id IS NULL AND warehouse_id IS NULL
            AND (
                (tracking_id IS NOT NULL AND warehouse_transfer_id IS NULL)
                OR (tracking_id IS NULL AND warehouse_transfer_id IS NOT NULL)
            ))
        OR
        (kind = 'receiver_advance_apply'
            AND receiver_id IS NOT NULL AND agent_id IS NULL AND warehouse_id IS NULL
            AND (
                (tracking_id IS NOT NULL AND warehouse_transfer_id IS NULL)
                OR (tracking_id IS NULL AND warehouse_transfer_id IS NOT NULL)
            ))
        OR
        (kind IN ('agent_advance_grant', 'agent_payment_out', 'agent_advance_apply')
            AND agent_id IS NOT NULL AND receiver_id IS NULL AND warehouse_id IS NULL)
        OR
        (kind = 'warehouse_payment_out'
            AND warehouse_id IS NOT NULL AND receiver_id IS NULL AND agent_id IS NULL)
    );

CREATE INDEX IF NOT EXISTS cash_movements_warehouse_created_idx
    ON cash_movements (warehouse_id, created_at DESC)
    WHERE warehouse_id IS NOT NULL AND voided_at IS NULL;

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/cash-movements/ombor', 'Moliya ombor: ro''yxat va to''lov', FALSE),
    ('/api/cash-movements/payable-warehouse', 'Moliya ombor to''lanishi kerak bo''lgan yozuvlar', FALSE),
    ('/api/zayavkas/:id', 'Zayavka ko''rish va tahrirlash', FALSE)
ON CONFLICT (route) DO UPDATE SET comment = EXCLUDED.comment, is_hidden = EXCLUDED.is_hidden;

-- Ensure GET detail route also covers PUT (same path pattern already exists as GET).
UPDATE routes SET comment = 'Zayavka ko''rish va tahrirlash'
WHERE route = '/api/zayavkas/:id';

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route IN (
      '/api/cash-movements/ombor',
      '/api/cash-movements/payable-warehouse'
  )
ON CONFLICT (user_id, route_id) DO NOTHING;

-- Users with chiqim get ombor routes too.
INSERT INTO permissions (user_id, route_id)
SELECT p.user_id, nr.id
FROM permissions p
JOIN routes oldr ON oldr.id = p.route_id AND oldr.route = '/api/cash-movements/chiqim'
CROSS JOIN routes nr
WHERE nr.route IN ('/api/cash-movements/ombor', '/api/cash-movements/payable-warehouse')
ON CONFLICT (user_id, route_id) DO NOTHING;
