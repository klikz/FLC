CREATE TABLE IF NOT EXISTS warehouse_kirim_transactions (
    id BIGSERIAL PRIMARY KEY,
    kirim_item_id BIGINT NOT NULL UNIQUE REFERENCES warehouse_kirim_items(id) ON DELETE CASCADE,
    warehouse_id BIGINT NOT NULL,
    warehouse_name TEXT NOT NULL,
    cargo_item_id BIGINT NOT NULL,
    tracking_id BIGINT NOT NULL,
    car_number TEXT NOT NULL DEFAULT '',
    loading_date DATE,
    agent_id BIGINT,
    agent_name TEXT,
    zayavka_id BIGINT NOT NULL,
    zayavka_name TEXT NOT NULL DEFAULT '',
    region_id BIGINT,
    region_name TEXT,
    cargo_name TEXT NOT NULL,
    cargo_model TEXT,
    cargo_quantity DOUBLE PRECISION NOT NULL,
    measurement_unit_id BIGINT,
    measurement_unit TEXT,
    batch TEXT,
    accepted_by BIGINT,
    accepted_by_username TEXT NOT NULL DEFAULT '',
    accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS warehouse_kirim_transactions_warehouse_accepted_idx
    ON warehouse_kirim_transactions (warehouse_id, accepted_at DESC, id DESC);

INSERT INTO warehouse_kirim_transactions (
    kirim_item_id,
    warehouse_id,
    warehouse_name,
    cargo_item_id,
    tracking_id,
    car_number,
    loading_date,
    agent_id,
    agent_name,
    zayavka_id,
    zayavka_name,
    region_id,
    region_name,
    cargo_name,
    cargo_model,
    cargo_quantity,
    measurement_unit_id,
    measurement_unit,
    batch,
    accepted_by,
    accepted_by_username,
    accepted_at
)
SELECT k.id,
       k.warehouse_id,
       COALESCE(w.name, ''),
       k.cargo_item_id,
       k.tracking_id,
       COALESCE(t.car_number, ''),
       t.loading_date,
       t.agent_id,
       a.name,
       c.zayavka_id,
       COALESCE(z.general_name, ''),
       z.region_id,
       rg.name,
       c.name,
       c.model,
       c.quantity,
       c.measurement_unit_id,
       COALESCE(mu.short_name, mu.name, ''),
       c.batch,
       k.accepted_by,
       COALESCE(u.username, ''),
       k.accepted_at
FROM warehouse_kirim_items k
JOIN warehouses w ON w.id = k.warehouse_id
JOIN trackings t ON t.id = k.tracking_id
JOIN zayavka_cargo_items c ON c.id = k.cargo_item_id
JOIN zayavkas z ON z.id = c.zayavka_id
LEFT JOIN agents a ON a.id = t.agent_id
LEFT JOIN regions rg ON rg.id = z.region_id
LEFT JOIN measurement_units mu ON mu.id = c.measurement_unit_id
LEFT JOIN users u ON u.id = k.accepted_by
ON CONFLICT (kirim_item_id) DO NOTHING;

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/warehouses/:id/kirim/transactions', 'Ombor kirim tranzaksiyalari tarixini ko''rish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route = '/api/warehouses/:id/kirim/transactions'
ON CONFLICT (user_id, route_id) DO NOTHING;
