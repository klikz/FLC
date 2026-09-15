CREATE TABLE IF NOT EXISTS zayavka_statuses (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#9a9a9a',
    load_rule TEXT,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CONSTRAINT zayavka_statuses_load_rule_check
        CHECK (load_rule IS NULL OR load_rule IN ('none', 'partial', 'full'))
);

CREATE UNIQUE INDEX IF NOT EXISTS zayavka_statuses_load_rule_active_uidx
    ON zayavka_statuses (load_rule)
    WHERE load_rule IS NOT NULL AND deleted_at IS NULL;

INSERT INTO zayavka_statuses (code, name, color, load_rule, sort_order) VALUES
    ('pending', 'Kutilmoqda', '#9a9a9a', 'none', 10),
    ('chala_ortildi', 'Chala ortildi /Xitoy', '#e6b800', 'partial', 20),
    ('toliq_ortildi', 'To''liq ortildi /Xitoy', '#2e7d32', 'full', 30)
ON CONFLICT (code) DO NOTHING;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'zayavkas_status_fkey'
    ) THEN
        ALTER TABLE zayavkas
            ADD CONSTRAINT zayavkas_status_fkey
            FOREIGN KEY (status) REFERENCES zayavka_statuses(code);
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS trackings (
    id BIGSERIAL PRIMARY KEY,
    zayavka_id BIGINT NOT NULL REFERENCES zayavkas(id) ON DELETE CASCADE,
    loading_date DATE NOT NULL,
    car_number TEXT NOT NULL,
    amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0,
    extra_costs_cny DOUBLE PRECISION NOT NULL DEFAULT 0,
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tracking_cargo_items (
    tracking_id BIGINT NOT NULL REFERENCES trackings(id) ON DELETE CASCADE,
    cargo_item_id BIGINT NOT NULL REFERENCES zayavka_cargo_items(id) ON DELETE CASCADE,
    PRIMARY KEY (tracking_id, cargo_item_id),
    UNIQUE (cargo_item_id)
);

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/zayavka-statuses', 'Zayavka statuslarini ko''rish va yaratish', FALSE),
    ('/api/zayavka-statuses/:code', 'Zayavka statusini o''chirish', FALSE),
    ('/api/trackings', 'Trackinglarni ko''rish va yaratish', FALSE),
    ('/api/trackings/:id', 'Tracking batafsil ma''lumotlari', FALSE),
    ('/api/trackings/:id/files', 'Tracking fayllarini yuklash', FALSE)
ON CONFLICT (route) DO NOTHING;
