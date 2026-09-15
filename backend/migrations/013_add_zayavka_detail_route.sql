INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/zayavkas/:id', 'Zayavka to''liq ma''lumotlarini ko''rish', FALSE)
ON CONFLICT (route) DO NOTHING;
