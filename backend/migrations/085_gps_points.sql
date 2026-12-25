CREATE TABLE IF NOT EXISTS gps_points (
    id          BIGSERIAL PRIMARY KEY,
    imei        TEXT NOT NULL,
    lat         DOUBLE PRECISION NOT NULL,
    lng         DOUBLE PRECISION NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gps_points_imei_recorded_idx ON gps_points (imei, recorded_at);
