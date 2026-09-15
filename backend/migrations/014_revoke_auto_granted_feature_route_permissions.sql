DELETE FROM permissions p
USING routes r
WHERE p.route_id = r.id
  AND r.route IN (
    '/api/zayavkas',
    '/api/zayavkas/active',
    '/api/zayavkas/:id',
    '/api/zayavkas/:id/ram-images',
    '/api/zayavkas/:id/documents',
    '/api/yur-types',
    '/api/yur-types/:id',
    '/api/measurement-units',
    '/api/measurement-units/:id'
  );
