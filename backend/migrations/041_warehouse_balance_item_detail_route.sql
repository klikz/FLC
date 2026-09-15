INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/warehouses/:id/balance/:balanceItemId', 'Ombor balans yukining to''liq ma''lumotlarini ko''rish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route = '/api/warehouses/:id/balance/:balanceItemId'
ON CONFLICT (user_id, route_id) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT p.user_id, r_new.id
FROM permissions p
JOIN routes r_old ON r_old.id = p.route_id
  AND r_old.route = '/api/warehouses/:id/balance'
CROSS JOIN routes r_new
WHERE r_new.route = '/api/warehouses/:id/balance/:balanceItemId'
ON CONFLICT (user_id, route_id) DO NOTHING;
