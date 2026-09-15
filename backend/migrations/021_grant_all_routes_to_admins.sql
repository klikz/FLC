-- Existing admins get every route; regular users keep only explicitly granted permissions.
INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
ON CONFLICT (user_id, route_id) DO NOTHING;
