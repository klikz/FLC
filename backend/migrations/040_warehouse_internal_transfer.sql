-- Balans status: yo'lda ichki ombor
ALTER TABLE warehouse_balance_items
DROP CONSTRAINT IF EXISTS warehouse_balance_items_status_check;

ALTER TABLE warehouse_balance_items
ADD CONSTRAINT warehouse_balance_items_status_check
    CHECK (status IN ('omborda', 'yolda_ichki', 'chiqarilgan'));

-- Tashqi → ichki transfer (STO)
CREATE TABLE IF NOT EXISTS warehouse_transfers (
    id BIGSERIAL PRIMARY KEY,
    from_warehouse_id BIGINT NOT NULL REFERENCES warehouses(id),
    to_warehouse_id BIGINT NOT NULL REFERENCES warehouses(id),
    car_number TEXT NOT NULL,
    loading_date DATE NOT NULL,
    driver_name TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'in_transit',
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT warehouse_transfers_status_check
        CHECK (status IN ('in_transit', 'partially_received', 'received')),
    CONSTRAINT warehouse_transfers_warehouses_check
        CHECK (from_warehouse_id <> to_warehouse_id)
);

CREATE TABLE IF NOT EXISTS warehouse_transfer_lines (
    id BIGSERIAL PRIMARY KEY,
    transfer_id BIGINT NOT NULL REFERENCES warehouse_transfers(id) ON DELETE CASCADE,
    balance_item_id BIGINT NOT NULL REFERENCES warehouse_balance_items(id),
    cargo_item_id BIGINT NOT NULL REFERENCES zayavka_cargo_items(id),
    zayavka_id BIGINT NOT NULL REFERENCES zayavkas(id),
    shipped_quantity DOUBLE PRECISION NOT NULL CHECK (shipped_quantity > 0),
    received_quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
    accepted_quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
    rejected_quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
    is_complete BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS warehouse_transfers_to_status_idx
    ON warehouse_transfers (to_warehouse_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS warehouse_transfer_lines_balance_idx
    ON warehouse_transfer_lines (balance_item_id);

CREATE INDEX IF NOT EXISTS warehouse_transfer_lines_zayavka_idx
    ON warehouse_transfer_lines (zayavka_id);

-- Zayavka statuslari: ichki ombor oqimi
ALTER TABLE zayavka_statuses
DROP CONSTRAINT IF EXISTS zayavka_statuses_load_rule_check;

DROP INDEX IF EXISTS zayavka_statuses_load_rule_active_uidx;

-- Avval tashqi ombor statuslari mavjudligini kafolatlash (typo fix uchun)
INSERT INTO zayavka_statuses (code, name, color, load_rule, sort_order) VALUES
    ('chala_omborda', 'Chala omborda', '#1565c0', 'chala_omborda', 40),
    ('toliq_omborda', 'To''liq omborda', '#1b5e20', 'toliq_omborda', 50)
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    color = EXCLUDED.color,
    load_rule = EXCLUDED.load_rule,
    sort_order = EXCLUDED.sort_order,
    deleted_at = NULL;

-- Eski typo status kodlarini to'g'rilash (Go dagi chala_ombora / toliq_ombora)
UPDATE zayavkas SET status = 'chala_omborda' WHERE status = 'chala_ombora';
UPDATE zayavkas SET status = 'toliq_omborda' WHERE status = 'toliq_ombora';

DELETE FROM zayavka_statuses s
WHERE s.code IN ('chala_ombora', 'toliq_ombora')
  AND NOT EXISTS (SELECT 1 FROM zayavkas z WHERE z.status = s.code);

INSERT INTO zayavka_statuses (code, name, color, load_rule, sort_order) VALUES
    ('chala_yolda_ichki', 'Chala yo''lda (ichki)', '#6a1b9a', 'chala_yolda_ichki', 55),
    ('toliq_yolda_ichki', 'To''liq yo''lda (ichki)', '#4a148c', 'toliq_yolda_ichki', 60),
    ('chala_ichki_omborda', 'Chala ichki omborda', '#00838f', 'chala_ichki_omborda', 65),
    ('toliq_ichki_omborda', 'To''liq ichki omborda', '#004d40', 'toliq_ichki_omborda', 70)
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    color = EXCLUDED.color,
    load_rule = EXCLUDED.load_rule,
    sort_order = EXCLUDED.sort_order,
    deleted_at = NULL;

-- Eski load_rule qiymatlarini tozalash (constraint uchun)
UPDATE zayavka_statuses
SET load_rule = NULL
WHERE load_rule IS NOT NULL
  AND load_rule NOT IN (
      'none',
      'chala_ortildi',
      'toliq_ortildi',
      'chala_omborda',
      'toliq_omborda',
      'chala_yolda_ichki',
      'toliq_yolda_ichki',
      'chala_ichki_omborda',
      'toliq_ichki_omborda'
  );

ALTER TABLE zayavka_statuses
DROP CONSTRAINT IF EXISTS zayavka_statuses_load_rule_check;

ALTER TABLE zayavka_statuses
ADD CONSTRAINT zayavka_statuses_load_rule_check
    CHECK (
        load_rule IS NULL
        OR load_rule IN (
            'none',
            'chala_ortildi',
            'toliq_ortildi',
            'chala_omborda',
            'toliq_omborda',
            'chala_yolda_ichki',
            'toliq_yolda_ichki',
            'chala_ichki_omborda',
            'toliq_ichki_omborda'
        )
    );

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/warehouse-transfers', 'Tashqi ombordan ichki omborga yuk ortish', FALSE),
    ('/api/warehouse-transfers/:id', 'Transfer ma''lumotlarini ko''rish', FALSE),
    ('/api/warehouse-transfers/:id/files', 'Transfer transport/haydovchi hujjatlarini yuklash', FALSE),
    ('/api/warehouses/:id/transfers/pending', 'Ichki ombor uchun yo''ldagi transferlar', FALSE),
    ('/api/warehouses/:id/transfers/:transferId/kirim', 'Ichki omborda transfer yukini qabul qilish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route IN (
    '/api/warehouse-transfers',
    '/api/warehouse-transfers/:id',
    '/api/warehouse-transfers/:id/files',
    '/api/warehouses/:id/transfers/pending',
    '/api/warehouses/:id/transfers/:transferId/kirim'
  )
ON CONFLICT (user_id, route_id) DO NOTHING;
