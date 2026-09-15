CREATE TABLE IF NOT EXISTS delivery_metrics (
    id BIGSERIAL PRIMARY KEY,
    active_drivers INT NOT NULL DEFAULT 0,
    pending_shipments INT NOT NULL DEFAULT 0,
    delivered_today INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO delivery_metrics (active_drivers, pending_shipments, delivered_today)
SELECT 24, 12, 31
WHERE NOT EXISTS (SELECT 1 FROM delivery_metrics);
