-- Zayavka GPS'i: qurilma tracking yoki ichki chiqim (transfer) reysiga biriktiriladi.
-- Faqat biriktirilgan davrdagi nuqtalar saqlanadi; qolgan vaqtda faqat gps_devices (oxirgi holat) yangilanadi.
CREATE TABLE IF NOT EXISTS gps_assignments (
    id         BIGSERIAL PRIMARY KEY,
    imei       TEXT NOT NULL,
    trip_kind  TEXT NOT NULL CHECK (trip_kind IN ('tracking', 'transfer')),
    trip_id    BIGINT NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ended_at   TIMESTAMPTZ
);

-- Bitta qurilma bir vaqtda faqat bitta ochiq reysga biriktiriladi.
CREATE UNIQUE INDEX IF NOT EXISTS gps_assignments_open_imei_uidx ON gps_assignments (imei) WHERE ended_at IS NULL;
CREATE INDEX IF NOT EXISTS gps_assignments_trip_idx ON gps_assignments (trip_kind, trip_id);

CREATE TABLE IF NOT EXISTS gps_assignment_zayavkas (
    assignment_id BIGINT NOT NULL REFERENCES gps_assignments (id) ON DELETE CASCADE,
    zayavka_id    BIGINT NOT NULL REFERENCES zayavkas (id) ON DELETE CASCADE,
    PRIMARY KEY (assignment_id, zayavka_id)
);

CREATE INDEX IF NOT EXISTS gps_assignment_zayavkas_zayavka_idx ON gps_assignment_zayavkas (zayavka_id);

CREATE TABLE IF NOT EXISTS gps_track_points (
    id            BIGSERIAL PRIMARY KEY,
    assignment_id BIGINT NOT NULL REFERENCES gps_assignments (id) ON DELETE CASCADE,
    lat           DOUBLE PRECISION NOT NULL,
    lng           DOUBLE PRECISION NOT NULL,
    speed         SMALLINT,
    course        SMALLINT,
    device_time   TIMESTAMPTZ NOT NULL,
    recorded_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gps_track_points_assignment_idx ON gps_track_points (assignment_id, device_time, id);

ALTER TABLE warehouse_transfers ADD COLUMN IF NOT EXISTS gps_device TEXT NOT NULL DEFAULT '';

-- GPS sozlamalari (masalan, USB orqali oxirgi yozilgan server adresi).
CREATE TABLE IF NOT EXISTS gps_settings (
    key        TEXT PRIMARY KEY,
    value      TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
