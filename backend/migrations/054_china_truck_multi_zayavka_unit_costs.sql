CREATE TABLE IF NOT EXISTS china_truck_settings (
    id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    max_weight_kg DOUBLE PRECISION NOT NULL DEFAULT 25000,
    max_volume_m3 DOUBLE PRECISION NOT NULL DEFAULT 120,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT china_truck_settings_weight_positive_check CHECK (max_weight_kg > 0),
    CONSTRAINT china_truck_settings_volume_positive_check CHECK (max_volume_m3 > 0)
);

INSERT INTO china_truck_settings (id, max_weight_kg, max_volume_m3)
VALUES (1, 25000, 120)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE trackings
    ALTER COLUMN zayavka_id DROP NOT NULL;

ALTER TABLE tracking_cargo_items
    ADD COLUMN IF NOT EXISTS amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE tracking_cargo_items
    DROP CONSTRAINT IF EXISTS tracking_cargo_items_amount_cny_nonnegative_check;

ALTER TABLE tracking_cargo_items
    ADD CONSTRAINT tracking_cargo_items_amount_cny_nonnegative_check
    CHECK (amount_cny >= 0);

CREATE TABLE IF NOT EXISTS cargo_unit_costs (
    id BIGSERIAL PRIMARY KEY,
    cargo_item_id BIGINT NOT NULL REFERENCES zayavka_cargo_items(id) ON DELETE CASCADE,
    agent_id BIGINT NOT NULL REFERENCES agents(id),
    tracking_id BIGINT REFERENCES trackings(id) ON DELETE SET NULL,
    shipped_quantity DOUBLE PRECISION NOT NULL DEFAULT 0,
    amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0,
    unit_cost DOUBLE PRECISION NOT NULL DEFAULT 0,
    weight_kg DOUBLE PRECISION NOT NULL DEFAULT 0,
    volume_m3 DOUBLE PRECISION NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT cargo_unit_costs_shipped_nonnegative_check CHECK (shipped_quantity >= 0),
    CONSTRAINT cargo_unit_costs_amount_nonnegative_check CHECK (amount_cny >= 0),
    CONSTRAINT cargo_unit_costs_unit_cost_nonnegative_check CHECK (unit_cost >= 0),
    CONSTRAINT cargo_unit_costs_weight_nonnegative_check CHECK (weight_kg >= 0),
    CONSTRAINT cargo_unit_costs_volume_nonnegative_check CHECK (volume_m3 >= 0)
);

CREATE INDEX IF NOT EXISTS cargo_unit_costs_agent_created_idx
    ON cargo_unit_costs (agent_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS cargo_unit_costs_cargo_created_idx
    ON cargo_unit_costs (cargo_item_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS cargo_unit_costs_tracking_idx
    ON cargo_unit_costs (tracking_id);

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/china-truck-settings', 'Xitoy yuk mashinasi sig''imini ko''rish va yangilash', FALSE),
    ('/api/cargo-unit-costs', 'Mahsulot tan narxlari tarixini ko''rish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.deleted_at IS NULL
  AND r.route IN ('/api/china-truck-settings', '/api/cargo-unit-costs')
ON CONFLICT (user_id, route_id) DO NOTHING;
