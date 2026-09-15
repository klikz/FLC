INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/warehouses/:id/kirim/recent', 'Omborning oxirgi kirimlarini ko''rish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route = '/api/warehouses/:id/kirim/recent'
ON CONFLICT (user_id, route_id) DO NOTHING;
