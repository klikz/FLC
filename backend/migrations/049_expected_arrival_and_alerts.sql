ALTER TABLE trackings
    ADD COLUMN IF NOT EXISTS expected_arrival_date DATE;

ALTER TABLE warehouse_transfers
    ADD COLUMN IF NOT EXISTS expected_arrival_date DATE;

CREATE INDEX IF NOT EXISTS trackings_expected_arrival_idx
    ON trackings (expected_arrival_date)
    WHERE expected_arrival_date IS NOT NULL;

CREATE INDEX IF NOT EXISTS warehouse_transfers_overdue_idx
    ON warehouse_transfers (expected_arrival_date, status)
    WHERE status <> 'received' AND expected_arrival_date IS NOT NULL;

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/zayavkas/alerts', 'Zayavka alertlari: kechikkan kelish va ochiq muammolar', FALSE)
ON CONFLICT (route) DO UPDATE SET comment = EXCLUDED.comment;

INSERT INTO permissions (user_id, route_id)
SELECT u.id, r.id
FROM users u
CROSS JOIN routes r
WHERE u.role = 'admin'
  AND u.deleted_at IS NULL
  AND r.route = '/api/zayavkas/alerts'
ON CONFLICT (user_id, route_id) DO NOTHING;
