-- Re-backfill finance view permissions (069 may have run before ops routes were granted).

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/finance/view-tracking-amounts', 'Pul ko''rinishi: tracking summalari', FALSE),
    ('/api/finance/view-warehouse-costs', 'Pul ko''rinishi: ombor / transfer xarajatlari', FALSE)
ON CONFLICT (route) DO UPDATE SET
    comment = EXCLUDED.comment,
    is_hidden = EXCLUDED.is_hidden;

INSERT INTO permissions (user_id, route_id)
SELECT DISTINCT p.user_id, nr.id
FROM permissions p
JOIN routes oldr ON oldr.id = p.route_id
CROSS JOIN routes nr
WHERE nr.route = '/api/finance/view-tracking-amounts'
  AND oldr.route IN ('/api/trackings', '/api/trackings/:id')
ON CONFLICT (user_id, route_id) DO NOTHING;

INSERT INTO permissions (user_id, route_id)
SELECT DISTINCT p.user_id, nr.id
FROM permissions p
JOIN routes oldr ON oldr.id = p.route_id
CROSS JOIN routes nr
WHERE nr.route = '/api/finance/view-warehouse-costs'
  AND oldr.route IN (
      '/api/warehouses/:id/balance',
      '/api/warehouses/:id/balance/:balanceItemId',
      '/api/warehouse-transfers',
      '/api/warehouse-transfers/:id'
  )
ON CONFLICT (user_id, route_id) DO NOTHING;
