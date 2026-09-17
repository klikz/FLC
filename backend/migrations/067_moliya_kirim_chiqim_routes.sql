-- Split Moliya kirim/chiqim routes and add synthetic finance view permissions.

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/cash-movements/kirim', 'Moliya kirim: ro''yxat va yaratish', FALSE),
    ('/api/cash-movements/chiqim', 'Moliya chiqim: ro''yxat va yaratish', FALSE),
    ('/api/finance/view-tracking-amounts', 'Pul ko''rinishi: tracking summalari', FALSE),
    ('/api/finance/view-warehouse-costs', 'Pul ko''rinishi: ombor / transfer xarajatlari', FALSE)
ON CONFLICT (route) DO UPDATE SET
    comment = EXCLUDED.comment,
    is_hidden = EXCLUDED.is_hidden;

-- Hide legacy combined cash-movements list/create route.
UPDATE routes
SET is_hidden = TRUE,
    comment = 'Moliya harakatlari (eski, yashirin)'
WHERE route = '/api/cash-movements';

-- Users who had the old combined route get both kirim and chiqim.
INSERT INTO permissions (user_id, route_id)
SELECT p.user_id, nr.id
FROM permissions p
JOIN routes oldr ON oldr.id = p.route_id AND oldr.route = '/api/cash-movements'
CROSS JOIN routes nr
WHERE nr.route IN ('/api/cash-movements/kirim', '/api/cash-movements/chiqim')
ON CONFLICT (user_id, route_id) DO NOTHING;

-- Preserve existing money visibility for users who already see those pages.
INSERT INTO permissions (user_id, route_id)
SELECT DISTINCT p.user_id, nr.id
FROM permissions p
JOIN routes oldr ON oldr.id = p.route_id
CROSS JOIN routes nr
WHERE nr.route = '/api/finance/view-tracking-amounts'
  AND oldr.route IN ('/api/trackings/:id', '/api/trackings')
ON CONFLICT (user_id, route_id) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT DISTINCT p.user_id, nr.id
FROM permissions p
JOIN routes oldr ON oldr.id = p.route_id
CROSS JOIN routes nr
WHERE nr.route = '/api/finance/view-warehouse-costs'
  AND oldr.route IN (
      '/api/warehouses/:id/balance/:balanceItemId',
      '/api/warehouses/:id/balance',
      '/api/warehouse-transfers/:id',
      '/api/warehouse-transfers'
  )
ON CONFLICT (user_id, route_id) DO NOTHING;

-- Admins get every new route.
INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route IN (
      '/api/cash-movements/kirim',
      '/api/cash-movements/chiqim',
      '/api/finance/view-tracking-amounts',
      '/api/finance/view-warehouse-costs'
  )
ON CONFLICT (user_id, route_id) DO NOTHING;
