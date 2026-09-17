INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/cash-movements/payable', 'Moliya agent to''lanishi kerak bo''lgan yozuvlar', FALSE)
ON CONFLICT (route) DO UPDATE SET comment = EXCLUDED.comment;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route = '/api/cash-movements/payable'
ON CONFLICT (user_id, route_id) DO NOTHING;
