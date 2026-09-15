CREATE TABLE IF NOT EXISTS warehouses (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS agents (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

ALTER TABLE trackings
ADD COLUMN IF NOT EXISTS warehouse_id BIGINT REFERENCES warehouses(id),
ADD COLUMN IF NOT EXISTS agent_id BIGINT REFERENCES agents(id);

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/warehouses', 'Omborlarni ko''rish va yaratish', FALSE),
    ('/api/warehouses/:id', 'Omborni o''chirish', FALSE),
    ('/api/agents', 'Agentlarni ko''rish va yaratish', FALSE),
    ('/api/agents/:id', 'Agentni o''chirish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route IN (
    '/api/warehouses',
    '/api/warehouses/:id',
    '/api/agents',
    '/api/agents/:id'
  )
ON CONFLICT (user_id, route_id) DO NOTHING;
