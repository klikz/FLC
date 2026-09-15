CREATE TABLE IF NOT EXISTS suppliers (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS receivers (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE zayavkas
ADD COLUMN IF NOT EXISTS supplier_id BIGINT REFERENCES suppliers(id),
ADD COLUMN IF NOT EXISTS receiver_id BIGINT REFERENCES receivers(id);

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/suppliers', 'Yetkazib beruvchilarni ko''rish va yaratish', FALSE),
    ('/api/suppliers/:id', 'Yetkazib beruvchini o''chirish', FALSE),
    ('/api/receivers', 'Qabul qiluvchilarni ko''rish va yaratish', FALSE),
    ('/api/receivers/:id', 'Qabul qiluvchini o''chirish', FALSE)
ON CONFLICT (route) DO NOTHING;
