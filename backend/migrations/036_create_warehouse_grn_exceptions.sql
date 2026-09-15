ALTER TABLE warehouse_kirim_items
ADD COLUMN IF NOT EXISTS planned_quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS shipped_quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS accepted_quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS rejected_quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_complete BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE warehouse_kirim_items k
SET planned_quantity = c.quantity,
    shipped_quantity = COALESCE(tci.shipped_quantity, c.quantity),
    accepted_quantity = c.quantity,
    rejected_quantity = 0,
    is_complete = TRUE
FROM zayavka_cargo_items c
LEFT JOIN tracking_cargo_items tci ON tci.cargo_item_id = c.id
WHERE c.id = k.cargo_item_id;

CREATE TABLE IF NOT EXISTS warehouse_grn (
    id BIGSERIAL PRIMARY KEY,
    warehouse_id BIGINT NOT NULL REFERENCES warehouses(id),
    zayavka_id BIGINT NOT NULL REFERENCES zayavkas(id),
    tracking_id BIGINT REFERENCES trackings(id),
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS warehouse_grn_lines (
    id BIGSERIAL PRIMARY KEY,
    grn_id BIGINT NOT NULL REFERENCES warehouse_grn(id) ON DELETE CASCADE,
    cargo_item_id BIGINT NOT NULL REFERENCES zayavka_cargo_items(id),
    planned_quantity DOUBLE PRECISION NOT NULL,
    shipped_quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
    received_quantity DOUBLE PRECISION NOT NULL,
    accepted_quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
    rejected_quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
    exception_code TEXT,
    comment TEXT,
    kirim_item_id BIGINT REFERENCES warehouse_kirim_items(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS warehouse_exceptions (
    id BIGSERIAL PRIMARY KEY,
    grn_line_id BIGINT NOT NULL REFERENCES warehouse_grn_lines(id) ON DELETE CASCADE,
    warehouse_id BIGINT NOT NULL REFERENCES warehouses(id),
    zayavka_id BIGINT NOT NULL REFERENCES zayavkas(id),
    cargo_item_id BIGINT NOT NULL REFERENCES zayavka_cargo_items(id),
    exception_code TEXT NOT NULL,
    quantity DOUBLE PRECISION NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    comment TEXT,
    created_by BIGINT REFERENCES users(id),
    created_by_username TEXT NOT NULL DEFAULT '',
    resolved_by BIGINT REFERENCES users(id),
    resolved_by_username TEXT,
    resolved_at TIMESTAMPTZ,
    resolution_comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT warehouse_exceptions_status_check
        CHECK (status IN ('open', 'under_review', 'resolved')),
    CONSTRAINT warehouse_exceptions_code_check
        CHECK (exception_code IN (
            'not_loaded',
            'short_shipment',
            'damaged',
            'wrong_item',
            'quality_hold',
            'refused'
        ))
);

CREATE INDEX IF NOT EXISTS warehouse_exceptions_warehouse_status_idx
    ON warehouse_exceptions (warehouse_id, status, created_at DESC);

ALTER TABLE warehouse_kirim_transactions
ADD COLUMN IF NOT EXISTS grn_line_id BIGINT REFERENCES warehouse_grn_lines(id),
ADD COLUMN IF NOT EXISTS planned_quantity DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS shipped_quantity DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS received_quantity DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS accepted_quantity DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS rejected_quantity DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS exception_code TEXT,
ADD COLUMN IF NOT EXISTS comment TEXT;

UPDATE warehouse_kirim_transactions t
SET planned_quantity = c.quantity,
    shipped_quantity = COALESCE(tci.shipped_quantity, c.quantity),
    received_quantity = c.quantity,
    accepted_quantity = c.quantity,
    rejected_quantity = 0
FROM zayavka_cargo_items c
LEFT JOIN tracking_cargo_items tci ON tci.cargo_item_id = c.id
WHERE c.id = t.cargo_item_id
  AND t.planned_quantity IS NULL;

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/warehouses/:id/exceptions', 'Ombor kirim muammolarini ko''rish', FALSE),
    ('/api/warehouse-exceptions/:id/resolve', 'Kirim muammosini yopish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route IN (
    '/api/warehouses/:id/exceptions',
    '/api/warehouse-exceptions/:id/resolve'
  )
ON CONFLICT (user_id, route_id) DO NOTHING;
