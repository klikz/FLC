CREATE TABLE IF NOT EXISTS warehouse_balance_items (
    id BIGSERIAL PRIMARY KEY,
    warehouse_id BIGINT NOT NULL REFERENCES warehouses(id),
    cargo_item_id BIGINT NOT NULL REFERENCES zayavka_cargo_items(id) ON DELETE CASCADE,
    kirim_item_id BIGINT NOT NULL REFERENCES warehouse_kirim_items(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    model TEXT,
    quantity DOUBLE PRECISION NOT NULL,
    measurement_unit_id BIGINT REFERENCES measurement_units(id),
    batch TEXT,
    zayavka_id BIGINT NOT NULL REFERENCES zayavkas(id),
    tracking_id BIGINT NOT NULL REFERENCES trackings(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (warehouse_id, cargo_item_id)
);

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/warehouses/:id/balance', 'Ombor balansidagi yuklar ro''yxatini ko''rish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route = '/api/warehouses/:id/balance'
ON CONFLICT (user_id, route_id) DO NOTHING;

-- Mavjud qabul qilingan yuklarni balansga ko'chirish
INSERT INTO warehouse_balance_items (
    warehouse_id, cargo_item_id, kirim_item_id,
    name, model, quantity, measurement_unit_id, batch,
    zayavka_id, tracking_id, created_at
)
SELECT k.warehouse_id,
       k.cargo_item_id,
       k.id,
       c.name,
       c.model,
       c.quantity,
       c.measurement_unit_id,
       c.batch,
       c.zayavka_id,
       k.tracking_id,
       k.accepted_at
FROM warehouse_kirim_items k
JOIN zayavka_cargo_items c ON c.id = k.cargo_item_id
ON CONFLICT (warehouse_id, cargo_item_id) DO NOTHING;
