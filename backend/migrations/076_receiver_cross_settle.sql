-- Mijoz/agent/ombor o'zaro yopilishi: kassa bo'lmagan receiver_cross_settle.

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
        'warehouse_payment_out',
        'receiver_cross_settle'
    ));

ALTER TABLE cash_movements
    DROP CONSTRAINT IF EXISTS cash_movements_kind_party_check;
ALTER TABLE cash_movements
    ADD CONSTRAINT cash_movements_kind_party_check
    CHECK (
        (kind IN ('receiver_in', 'receiver_advance_in')
            AND receiver_id IS NOT NULL AND agent_id IS NULL AND warehouse_id IS NULL)
        OR
        (kind IN ('receiver_tracking_in', 'receiver_advance_apply', 'receiver_cross_settle')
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
