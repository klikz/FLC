CREATE TABLE IF NOT EXISTS shipments (
    id BIGSERIAL PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL,
    route TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO shipments (order_number, status, route)
VALUES
    ('ORD-1034', 'in transit', 'Almaty -> Astana'),
    ('ORD-1035', 'delivered', 'Shymkent -> Almaty')
ON CONFLICT (order_number) DO NOTHING;
