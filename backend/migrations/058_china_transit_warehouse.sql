-- China transit system warehouse + move open transfer stock off tashqi balance

ALTER TABLE warehouses
    DROP CONSTRAINT IF EXISTS warehouses_type_check;

ALTER TABLE warehouses
    ADD CONSTRAINT warehouses_type_check
    CHECK (warehouse_type IN ('tashqi', 'ichki', 'tranzit'));

INSERT INTO warehouses (name, warehouse_type)
VALUES ('Xitoy-tranzit', 'tranzit')
ON CONFLICT (name) DO UPDATE
SET deleted_at = NULL,
    warehouse_type = 'tranzit';

-- Backfill: remaining open transfer qty tashqi → tranzit; retarget transfer lines
DO $$
DECLARE
    transit_wid BIGINT;
    rec RECORD;
    transit_bid BIGINT;
    rem DOUBLE PRECISION;
    left_qty DOUBLE PRECISION;
BEGIN
    SELECT id INTO transit_wid
    FROM warehouses
    WHERE warehouse_type = 'tranzit'
      AND deleted_at IS NULL
    ORDER BY id
    LIMIT 1;

    IF transit_wid IS NULL THEN
        RAISE EXCEPTION 'Xitoy-tranzit warehouse missing';
    END IF;

    FOR rec IN
        SELECT tl.id AS line_id,
               tl.balance_item_id AS old_balance_id,
               tl.cargo_item_id,
               GREATEST(tl.shipped_quantity - tl.received_quantity, 0) AS remaining,
               b.kirim_item_id,
               b.name,
               b.model,
               b.measurement_unit_id,
               b.batch,
               b.zayavka_id,
               b.tracking_id
        FROM warehouse_transfer_lines tl
        JOIN warehouse_transfers t ON t.id = tl.transfer_id
        JOIN warehouse_balance_items b ON b.id = tl.balance_item_id
        JOIN warehouses w ON w.id = b.warehouse_id
        WHERE t.status IN ('in_transit', 'partially_received')
          AND tl.is_complete = FALSE
          AND GREATEST(tl.shipped_quantity - tl.received_quantity, 0) > 0
          AND w.warehouse_type = 'tashqi'
        ORDER BY tl.id
    LOOP
        rem := rec.remaining;

        INSERT INTO warehouse_balance_items (
            warehouse_id, cargo_item_id, kirim_item_id,
            name, model, quantity, measurement_unit_id, batch,
            zayavka_id, tracking_id, status
        ) VALUES (
            transit_wid,
            rec.cargo_item_id,
            rec.kirim_item_id,
            rec.name,
            rec.model,
            rem,
            rec.measurement_unit_id,
            rec.batch,
            rec.zayavka_id,
            rec.tracking_id,
            'yolda_ichki'
        )
        ON CONFLICT (warehouse_id, cargo_item_id) DO UPDATE
        SET quantity = warehouse_balance_items.quantity + EXCLUDED.quantity,
            status = 'yolda_ichki'
        RETURNING id INTO transit_bid;

        UPDATE warehouse_balance_items
        SET quantity = GREATEST(quantity - rem, 0),
            status = CASE
                WHEN GREATEST(quantity - rem, 0) <= 0 THEN 'chiqarilgan'
                ELSE 'omborda'
            END
        WHERE id = rec.old_balance_id
        RETURNING quantity INTO left_qty;

        UPDATE warehouse_transfer_lines
        SET balance_item_id = transit_bid
        WHERE id = rec.line_id;
    END LOOP;
END $$;

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/warehouse-transfers/in-transit', 'Xitoy-tranzitdagi yo''ldagi transferlar ro''yxati', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.deleted_at IS NULL
  AND r.route = '/api/warehouse-transfers/in-transit'
ON CONFLICT (user_id, route_id) DO NOTHING;
