CREATE TABLE IF NOT EXISTS yur_types (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO yur_types (name) VALUES
    ('Tayyor maxsulot'),
    ('Xom ashyo yoki ehtiyor qismlari'),
    ('Uskuna (oborudonanie)')
ON CONFLICT (name) DO NOTHING;

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/yur-types', 'Yuk turlarini ko''rish va yaratish', FALSE),
    ('/api/yur-types/:id', 'Yuk turini o''chirish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE r.route IN ('/api/yur-types', '/api/yur-types/:id')
  AND u.deleted_at IS NULL
ON CONFLICT (user_id, route_id) DO NOTHING;
