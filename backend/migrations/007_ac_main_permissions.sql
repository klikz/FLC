ALTER TABLE routes ADD COLUMN IF NOT EXISTS is_hidden BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE routes RENAME COLUMN path TO route;

ALTER TABLE routes DROP COLUMN IF EXISTS name;

UPDATE routes SET route = '/api/admin/users' WHERE route = '/admin/users';
UPDATE routes SET route = '/api/admin/users/:id' WHERE route = '/admin/users/:id';
DELETE FROM routes WHERE route = '/';

CREATE TABLE IF NOT EXISTS permissions (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    route_id BIGINT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, route_id)
);

INSERT INTO permissions (user_id, route_id)
SELECT user_id, route_id
FROM user_route_permissions
WHERE allowed = TRUE
ON CONFLICT (user_id, route_id) DO NOTHING;

DROP TABLE IF EXISTS user_route_permissions;

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/profile', 'Joriy foydalanuvchi profili', TRUE),
    ('/api/shipments', 'Yuk tashishlar ro''yxatini ko''rish', FALSE),
    ('/api/admin/dashboard', 'Administrator panel ko''rsatkichlari', FALSE),
    ('/api/admin/users/:id/password', 'Foydalanuvchi parolini yangilash', FALSE),
    ('/api/admin/users/:id/permissions', 'Foydalanuvchi route ruxsatlarini ko''rish', FALSE),
    ('/api/admin/users/permission/:id', 'Foydalanuvchi route ruxsatlarini o''zgartirish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
ON CONFLICT (user_id, route_id) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE r.route = '/api/profile'
  AND u.deleted_at IS NULL
ON CONFLICT (user_id, route_id) DO NOTHING;

WITH detail_users AS (
    SELECT DISTINCT p.user_id
    FROM permissions p
    INNER JOIN routes r ON r.id = p.route_id
    WHERE r.route = '/api/admin/users/:id'
),
helper_routes AS (
    SELECT id FROM routes
    WHERE route IN ('/api/admin/users/:id/password')
)
INSERT INTO permissions (user_id, route_id)
SELECT detail_users.user_id, helper_routes.id
FROM detail_users
CROSS JOIN helper_routes
ON CONFLICT (user_id, route_id) DO NOTHING;

WITH list_users AS (
    SELECT DISTINCT p.user_id
    FROM permissions p
    INNER JOIN routes r ON r.id = p.route_id
    WHERE r.route = '/api/admin/users'
),
helper_routes AS (
    SELECT id FROM routes
    WHERE route IN ('/api/shipments')
)
INSERT INTO permissions (user_id, route_id)
SELECT list_users.user_id, helper_routes.id
FROM list_users
CROSS JOIN helper_routes
ON CONFLICT (user_id, route_id) DO NOTHING;
