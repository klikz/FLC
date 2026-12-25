-- Zayavka tender summasi (USD va CNY alohida, convert yo'q) va zayavkalar hisoboti.

ALTER TABLE zayavkas
    ADD COLUMN IF NOT EXISTS tender_amount_usd DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS tender_amount_cny DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE zayavkas DROP CONSTRAINT IF EXISTS zayavkas_tender_amount_check;
ALTER TABLE zayavkas
    ADD CONSTRAINT zayavkas_tender_amount_check
    CHECK (tender_amount_usd >= 0 AND tender_amount_cny >= 0);

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/reports/zayavkas', 'Zayavkalar hisoboti (tender va chiqimlar)', FALSE),
    ('/api/reports/zayavkas/:id', 'Zayavka hisoboti tafsiloti (pozitsiyalar bo''yicha chiqimlar)', FALSE)
ON CONFLICT (route) DO UPDATE SET comment = EXCLUDED.comment;

-- Agent hisobotini ko'radiganlarga zayavka hisoboti.
INSERT INTO permissions (user_id, route_id)
SELECT DISTINCT p.user_id, nr.id
FROM permissions p
JOIN routes oldr ON oldr.id = p.route_id AND oldr.route = '/api/reports/agents'
CROSS JOIN routes nr
WHERE nr.route IN ('/api/reports/zayavkas', '/api/reports/zayavkas/:id')
ON CONFLICT (user_id, route_id) DO NOTHING;
