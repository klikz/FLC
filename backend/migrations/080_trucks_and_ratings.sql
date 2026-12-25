-- Furalar ma'lumotnomasi: mashina nomeri + haydovchi; tashishlarga bog'lash va 1-5 baho.

CREATE TABLE IF NOT EXISTS trucks (
    id BIGSERIAL PRIMARY KEY,
    plate_number TEXT NOT NULL,
    driver_name TEXT NOT NULL DEFAULT '',
    driver_phone TEXT NOT NULL DEFAULT '',
    truck_model TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Bitta nomer uchun bitta yozuv (o'chirilgani ham): qayta kiritilganda o'sha yozuv tiklanadi.
-- Bo'shliqlar hisobga olinmaydi: "01 A 123 BC" = "01A123BC".
CREATE UNIQUE INDEX IF NOT EXISTS trucks_plate_key_uidx
    ON trucks (UPPER(regexp_replace(plate_number, '\s', '', 'g')));

ALTER TABLE trackings
    ADD COLUMN IF NOT EXISTS truck_id BIGINT REFERENCES trucks(id),
    ADD COLUMN IF NOT EXISTS driver_name TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS driver_phone TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS arrived_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS rating SMALLINT,
    ADD COLUMN IF NOT EXISTS rating_comment TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS rated_by BIGINT REFERENCES users(id),
    ADD COLUMN IF NOT EXISTS rated_at TIMESTAMPTZ;

ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS truck_id BIGINT REFERENCES trucks(id),
    ADD COLUMN IF NOT EXISTS driver_phone TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS arrived_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS rating SMALLINT,
    ADD COLUMN IF NOT EXISTS rating_comment TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS rated_by BIGINT REFERENCES users(id),
    ADD COLUMN IF NOT EXISTS rated_at TIMESTAMPTZ;

ALTER TABLE warehouse_gdn
    ADD COLUMN IF NOT EXISTS truck_id BIGINT REFERENCES trucks(id);

ALTER TABLE trackings DROP CONSTRAINT IF EXISTS trackings_rating_check;
ALTER TABLE trackings
    ADD CONSTRAINT trackings_rating_check CHECK (rating IS NULL OR rating BETWEEN 1 AND 5);
ALTER TABLE warehouse_transfers DROP CONSTRAINT IF EXISTS warehouse_transfers_rating_check;
ALTER TABLE warehouse_transfers
    ADD CONSTRAINT warehouse_transfers_rating_check CHECK (rating IS NULL OR rating BETWEEN 1 AND 5);

CREATE INDEX IF NOT EXISTS trackings_truck_idx ON trackings (truck_id) WHERE truck_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS warehouse_transfers_truck_idx ON warehouse_transfers (truck_id) WHERE truck_id IS NOT NULL;

-- Backfill: mavjud erkin matnli nomerlardan furalar.
WITH plates AS (
    SELECT UPPER(regexp_replace(car_number, '\s', '', 'g')) AS plate_key,
           UPPER(regexp_replace(btrim(car_number), '\s+', ' ', 'g')) AS plate,
           '' AS driver_name, '' AS driver_phone, created_at
    FROM trackings WHERE btrim(COALESCE(car_number, '')) <> ''
    UNION ALL
    SELECT UPPER(regexp_replace(car_number, '\s', '', 'g')),
           UPPER(regexp_replace(btrim(car_number), '\s+', ' ', 'g')),
           btrim(COALESCE(driver_name, '')), '', created_at
    FROM warehouse_transfers WHERE btrim(COALESCE(car_number, '')) <> ''
    UNION ALL
    SELECT UPPER(regexp_replace(car_number, '\s', '', 'g')),
           UPPER(regexp_replace(btrim(car_number), '\s+', ' ', 'g')),
           btrim(COALESCE(driver_name, '')), btrim(COALESCE(driver_phone, '')), created_at
    FROM warehouse_gdn WHERE btrim(COALESCE(car_number, '')) <> ''
),
latest AS (
    SELECT plate_key,
           (SELECT p2.plate FROM plates p2
            WHERE p2.plate_key = p.plate_key
            ORDER BY p2.created_at DESC LIMIT 1) AS plate,
           COALESCE((SELECT p2.driver_name FROM plates p2
                     WHERE p2.plate_key = p.plate_key AND p2.driver_name <> ''
                     ORDER BY p2.created_at DESC LIMIT 1), '') AS driver_name,
           COALESCE((SELECT p2.driver_phone FROM plates p2
                     WHERE p2.plate_key = p.plate_key AND p2.driver_phone <> ''
                     ORDER BY p2.created_at DESC LIMIT 1), '') AS driver_phone,
           MIN(created_at) AS created_at
    FROM plates p
    GROUP BY plate_key
)
INSERT INTO trucks (plate_number, driver_name, driver_phone, created_at)
SELECT plate, driver_name, driver_phone, created_at FROM latest
ON CONFLICT DO NOTHING;

UPDATE trackings t SET truck_id = tr.id
FROM trucks tr
WHERE t.truck_id IS NULL AND UPPER(regexp_replace(t.car_number, '\s', '', 'g')) = UPPER(regexp_replace(tr.plate_number, '\s', '', 'g'));

UPDATE warehouse_transfers t SET truck_id = tr.id
FROM trucks tr
WHERE t.truck_id IS NULL AND UPPER(regexp_replace(t.car_number, '\s', '', 'g')) = UPPER(regexp_replace(tr.plate_number, '\s', '', 'g'));

UPDATE warehouse_gdn g SET truck_id = tr.id
FROM trucks tr
WHERE g.truck_id IS NULL AND btrim(COALESCE(g.car_number, '')) <> ''
  AND UPPER(regexp_replace(g.car_number, '\s', '', 'g')) = UPPER(regexp_replace(tr.plate_number, '\s', '', 'g'));

-- Backfill: haqiqiy yetib borish = birinchi GRN (kirim) sanasi.
UPDATE trackings t SET arrived_at = sub.first_at
FROM (
    SELECT g.tracking_id, g.warehouse_id, MIN(g.created_at) AS first_at
    FROM warehouse_grn g
    WHERE g.tracking_id IS NOT NULL
    GROUP BY g.tracking_id, g.warehouse_id
) sub
WHERE t.arrived_at IS NULL AND sub.tracking_id = t.id AND sub.warehouse_id = t.warehouse_id;

UPDATE warehouse_transfers t SET arrived_at = (
    SELECT MIN(g.created_at)
    FROM warehouse_grn g
    WHERE g.warehouse_id = t.to_warehouse_id
      AND g.created_at >= t.created_at
      AND g.zayavka_id IN (SELECT tl.zayavka_id FROM warehouse_transfer_lines tl WHERE tl.transfer_id = t.id)
)
WHERE t.arrived_at IS NULL AND t.status IN ('partially_received', 'received');

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/trucks', 'Furalarni ko''rish va yaratish', FALSE),
    ('/api/trucks/:id', 'Furani tahrirlash va o''chirish', FALSE),
    ('/api/trucks/:id/files', 'Fura (haydovchi guvohnomasi) fayllarini yuklash va o''chirish', FALSE),
    ('/api/reports/trucks', 'Furalar hisoboti (tashishlar ro''yxati)', FALSE),
    ('/api/reports/trucks/:kind/:id/rating', 'Tashishga baho va izoh qo''yish', FALSE),
    ('/api/reports/trucks/:kind/:id/arrival', 'Tashishning haqiqiy yetib borish sanasini tuzatish', FALSE)
ON CONFLICT (route) DO UPDATE SET comment = EXCLUDED.comment, is_hidden = EXCLUDED.is_hidden;

-- Mashina kiritadigan foydalanuvchilarga fura ro'yxati/yaratish.
INSERT INTO permissions (user_id, route_id)
SELECT DISTINCT p.user_id, nr.id
FROM permissions p
JOIN routes oldr ON oldr.id = p.route_id
    AND oldr.route IN ('/api/trackings', '/api/warehouse-transfers', '/api/warehouses/:id/chiqim', '/api/agents')
CROSS JOIN routes nr
WHERE nr.route IN ('/api/trucks', '/api/trucks/:id', '/api/trucks/:id/files')
ON CONFLICT (user_id, route_id) DO NOTHING;

-- Agent hisobotini ko'radiganlarga fura hisoboti.
INSERT INTO permissions (user_id, route_id)
SELECT DISTINCT p.user_id, nr.id
FROM permissions p
JOIN routes oldr ON oldr.id = p.route_id AND oldr.route = '/api/reports/agents'
CROSS JOIN routes nr
WHERE nr.route IN (
    '/api/reports/trucks',
    '/api/reports/trucks/:kind/:id/rating',
    '/api/reports/trucks/:kind/:id/arrival'
)
ON CONFLICT (user_id, route_id) DO NOTHING;
