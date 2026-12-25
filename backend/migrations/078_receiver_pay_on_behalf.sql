-- Mijoz nomidan agent/ombor to'lovi: settle_side + idempotency + receiver-pay route.

ALTER TABLE cash_movements
    ADD COLUMN IF NOT EXISTS settle_side TEXT,
    ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_settle_side_check;
ALTER TABLE cash_movements
    ADD CONSTRAINT cash_movements_settle_side_check
    CHECK (settle_side IS NULL OR settle_side IN ('agent', 'warehouse'));

CREATE UNIQUE INDEX IF NOT EXISTS cash_movements_idempotency_key_uidx
    ON cash_movements (idempotency_key)
    WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS cash_movements_cross_settle_side_idx
    ON cash_movements (tracking_id, warehouse_transfer_id, receiver_id, settle_side)
    WHERE kind = 'receiver_cross_settle' AND voided_at IS NULL;

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/cash-movements/receiver-pay', 'Moliya: mijoz nomidan agent/ombor to''lovi', FALSE)
ON CONFLICT (route) DO UPDATE SET comment = EXCLUDED.comment, is_hidden = EXCLUDED.is_hidden;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route = '/api/cash-movements/receiver-pay'
ON CONFLICT (user_id, route_id) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT DISTINCT p.user_id, nr.id
FROM permissions p
JOIN routes oldr ON oldr.id = p.route_id
    AND oldr.route IN ('/api/cash-movements/kirim', '/api/cash-movements/chiqim', '/api/cash-movements/ombor')
CROSS JOIN routes nr
WHERE nr.route = '/api/cash-movements/receiver-pay'
ON CONFLICT (user_id, route_id) DO NOTHING;
