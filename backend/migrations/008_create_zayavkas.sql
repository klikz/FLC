CREATE TABLE IF NOT EXISTS zayavkas (
    id BIGSERIAL PRIMARY KEY,
    order_number TEXT NOT NULL,
    route TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/zayavkas', 'Yangi zayavka yaratish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE r.route = '/api/zayavkas'
  AND u.deleted_at IS NULL
ON CONFLICT (user_id, route_id) DO NOTHING;
