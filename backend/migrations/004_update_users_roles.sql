ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

UPDATE users SET role = 'user' WHERE role = 'operator';

ALTER TABLE users ALTER COLUMN role SET DEFAULT 'user';

INSERT INTO users (username, password, role)
VALUES ('user', 'user123', 'user')
ON CONFLICT (username) DO NOTHING;
