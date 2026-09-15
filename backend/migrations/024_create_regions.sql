CREATE TABLE IF NOT EXISTS regions (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/regions', 'Regionlarni ko''rish va yaratish', FALSE),
    ('/api/regions/:id', 'Regionni o''chirish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route IN ('/api/regions', '/api/regions/:id')
ON CONFLICT (user_id, route_id) DO NOTHING;
