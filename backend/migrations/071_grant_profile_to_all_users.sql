-- Ensure every active user can call /api/profile (hidden from permissions UI).

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/profile', 'Joriy foydalanuvchi profili', TRUE)
ON CONFLICT (route) DO UPDATE SET
    comment = EXCLUDED.comment,
    is_hidden = TRUE;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE r.route = '/api/profile'
  AND u.deleted_at IS NULL
ON CONFLICT (user_id, route_id) DO NOTHING;
