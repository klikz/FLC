CREATE TABLE IF NOT EXISTS warehouse_kirim_items (
    id BIGSERIAL PRIMARY KEY,
    warehouse_id BIGINT NOT NULL REFERENCES warehouses(id),
    cargo_item_id BIGINT NOT NULL REFERENCES zayavka_cargo_items(id) ON DELETE CASCADE,
    tracking_id BIGINT NOT NULL REFERENCES trackings(id) ON DELETE CASCADE,
    accepted_by BIGINT REFERENCES users(id),
    accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (warehouse_id, cargo_item_id)
);

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/warehouses/:id/zayavkas/:zayavkaId', 'Ombordagi zayavka kirim ma''lumotlarini ko''rish', FALSE),
    ('/api/warehouses/:id/kirim', 'Omborga yuk qabul qilish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route IN (
    '/api/warehouses/:id/zayavkas/:zayavkaId',
    '/api/warehouses/:id/kirim'
  )
ON CONFLICT (user_id, route_id) DO NOTHING;
