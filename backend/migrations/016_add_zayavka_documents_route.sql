INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/zayavkas/:id/documents', 'Zayavka yuk mashina hujjatlarini ko''rish va yuklash', FALSE)
ON CONFLICT (route) DO UPDATE
SET comment = EXCLUDED.comment,
    is_hidden = EXCLUDED.is_hidden;
