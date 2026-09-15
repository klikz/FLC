INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/zayavkas/:id/ram-images', 'Zayavka RAM rasmlarini yuklash', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE r.route = '/api/zayavkas/:id/ram-images'
  AND u.deleted_at IS NULL
ON CONFLICT (user_id, route_id) DO NOTHING;
