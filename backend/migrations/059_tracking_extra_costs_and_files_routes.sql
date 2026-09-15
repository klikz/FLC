INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/trackings/:id/extra-costs', 'Tracking qo''shimcha xarajatini yangilash', FALSE),
    ('/api/trackings/:id/files', 'Tracking fayllarini yuklash va o''chirish', FALSE)
ON CONFLICT (route) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.deleted_at IS NULL
  AND r.route IN (
    '/api/trackings/:id/extra-costs',
    '/api/trackings/:id/files'
  )
ON CONFLICT (user_id, route_id) DO NOTHING;
