-- Mutual tracking settle: receiver_tracking_in + receiver-unpaid route.
-- Legacy agent_advance_* kinds stay in CHECK for existing rows; new creates are rejected in app code.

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
        'receiver_advance_apply'
    ));

ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_kind_party_check;

ALTER TABLE cash_movements
    ADD CONSTRAINT cash_movements_kind_party_check
    CHECK (
        (kind IN ('receiver_in', 'receiver_advance_in')
            AND receiver_id IS NOT NULL AND agent_id IS NULL)
        OR
        (kind = 'receiver_tracking_in'
            AND receiver_id IS NOT NULL AND agent_id IS NULL AND tracking_id IS NOT NULL)
        OR
        (kind = 'receiver_advance_apply'
            AND receiver_id IS NOT NULL AND agent_id IS NULL AND tracking_id IS NOT NULL)
        OR
        (kind IN ('agent_advance_grant', 'agent_payment_out', 'agent_advance_apply')
            AND agent_id IS NOT NULL AND receiver_id IS NULL)
    );

UPDATE cash_movements
SET direction = 'in'
WHERE kind = 'receiver_tracking_in' AND direction <> 'in';

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/cash-movements/receiver-unpaid', 'Moliya mijoz to''lanmagan trackinglar', FALSE)
ON CONFLICT (route) DO UPDATE SET comment = EXCLUDED.comment;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route = '/api/cash-movements/receiver-unpaid'
ON CONFLICT (user_id, route_id) DO NOTHING;
