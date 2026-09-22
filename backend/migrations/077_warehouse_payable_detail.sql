-- Warehouse payable detail page for Moliya Ombor

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/cash-movements/payable-warehouse-detail', 'Moliya ombor to''lov detal sahifasi', FALSE)
ON CONFLICT (route) DO UPDATE SET comment = EXCLUDED.comment, is_hidden = EXCLUDED.is_hidden;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route = '/api/cash-movements/payable-warehouse-detail'
ON CONFLICT (user_id, route_id) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT p.user_id, nr.id
FROM permissions p
JOIN routes oldr ON oldr.id = p.route_id AND oldr.route = '/api/cash-movements/payable-warehouse'
CROSS JOIN routes nr
WHERE nr.route = '/api/cash-movements/payable-warehouse-detail'
ON CONFLICT (user_id, route_id) DO NOTHING;
