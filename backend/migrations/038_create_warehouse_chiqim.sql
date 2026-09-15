-- Chiqim (Goods Dispatch Note / GDN) — kirim (GRN) ga simmetrik chiqim hujjati
CREATE TABLE IF NOT EXISTS warehouse_gdn (
    id BIGSERIAL PRIMARY KEY,
    warehouse_id BIGINT NOT NULL REFERENCES warehouses(id),
    recipient_name TEXT,
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS warehouse_gdn_lines (
    id BIGSERIAL PRIMARY KEY,
    gdn_id BIGINT NOT NULL REFERENCES warehouse_gdn(id) ON DELETE CASCADE,
    balance_item_id BIGINT NOT NULL REFERENCES warehouse_balance_items(id),
    cargo_item_id BIGINT NOT NULL REFERENCES zayavka_cargo_items(id),
    available_quantity DOUBLE PRECISION NOT NULL,
    dispatched_quantity DOUBLE PRECISION NOT NULL CHECK (dispatched_quantity > 0),
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS warehouse_chiqim_transactions (
    id BIGSERIAL PRIMARY KEY,
    gdn_line_id BIGINT REFERENCES warehouse_gdn_lines(id),
    balance_item_id BIGINT NOT NULL,
    warehouse_id BIGINT NOT NULL,
    warehouse_name TEXT NOT NULL,
    cargo_item_id BIGINT NOT NULL,
    tracking_id BIGINT,
    car_number TEXT,
    loading_date DATE,
    zayavka_id BIGINT NOT NULL,
    zayavka_name TEXT NOT NULL DEFAULT '',
    region_id BIGINT,
    region_name TEXT,
    cargo_name TEXT NOT NULL,
    cargo_model TEXT,
    measurement_unit TEXT,
    batch TEXT,
    available_quantity DOUBLE PRECISION NOT NULL,
    dispatched_quantity DOUBLE PRECISION NOT NULL,
    balance_after DOUBLE PRECISION NOT NULL,
    recipient_name TEXT,
    comment TEXT,
    dispatched_by BIGINT,
    dispatched_by_username TEXT NOT NULL DEFAULT '',
    dispatched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS warehouse_chiqim_transactions_warehouse_dispatched_idx
    ON warehouse_chiqim_transactions (warehouse_id, dispatched_at DESC, id DESC);

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/warehouses/:id/chiqim', 'Ombordan yuk chiqarish', FALSE),
    ('/api/warehouses/:id/chiqim/recent', 'Omborning oxirgi chiqimlarini ko''rish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route IN (
    '/api/warehouses/:id/chiqim',
    '/api/warehouses/:id/chiqim/recent'
  )
ON CONFLICT (user_id, route_id) DO NOTHING;
