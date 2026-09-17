-- Payable detail page for Moliya Chiqim

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/cash-movements/payable-detail', 'Moliya agent to''lov detal sahifasi', FALSE)
ON CONFLICT (route) DO UPDATE SET comment = EXCLUDED.comment;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route = '/api/cash-movements/payable-detail'
ON CONFLICT (user_id, route_id) DO NOTHING;
