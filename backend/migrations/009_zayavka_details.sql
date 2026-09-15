CREATE TABLE IF NOT EXISTS measurement_units (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    short_name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE zayavkas DROP COLUMN IF EXISTS order_number;
ALTER TABLE zayavkas DROP COLUMN IF EXISTS route;
ALTER TABLE zayavkas DROP COLUMN IF EXISTS description;

ALTER TABLE zayavkas ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'tayyor_maxsulot';
ALTER TABLE zayavkas ADD COLUMN IF NOT EXISTS quantity INT NOT NULL DEFAULT 0;
ALTER TABLE zayavkas ADD COLUMN IF NOT EXISTS weight DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE zayavkas ADD COLUMN IF NOT EXISTS volume_length DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE zayavkas ADD COLUMN IF NOT EXISTS volume_width DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE zayavkas ADD COLUMN IF NOT EXISTS volume_height DOUBLE PRECISION NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS zayavka_vehicle_documents (
    id BIGSERIAL PRIMARY KEY,
    zayavka_id BIGINT NOT NULL REFERENCES zayavkas(id) ON DELETE CASCADE,
    ram_number TEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS zayavka_cargo_items (
    id BIGSERIAL PRIMARY KEY,
    zayavka_id BIGINT NOT NULL REFERENCES zayavkas(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    model TEXT,
    quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
    measurement_unit_id BIGINT NOT NULL REFERENCES measurement_units(id),
    batch TEXT,
    sort_order INT NOT NULL DEFAULT 0
);

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/measurement-units', 'O''lchov birliklari ro''yxatini ko''rish va yaratish', FALSE),
    ('/api/measurement-units/:id', 'O''lchov birligini o''chirish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE r.route IN ('/api/measurement-units', '/api/measurement-units/:id')
  AND u.deleted_at IS NULL
ON CONFLICT (user_id, route_id) DO NOTHING;

INSERT INTO measurement_units (name, short_name) VALUES
    ('Dona', 'dona'),
    ('Kilogramm', 'kg'),
    ('Tonna', 't')
ON CONFLICT (short_name) DO NOTHING;
