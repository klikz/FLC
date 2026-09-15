ALTER TABLE zayavkas
ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE;

UPDATE zayavkas
SET active = TRUE
WHERE active IS NULL;

INSERT INTO routes (route, comment, is_hidden) VALUES
    ('/api/zayavkas/active', 'Active zayavkalar ro''yxatini ko''rish', FALSE)
ON CONFLICT (route) DO NOTHING;
