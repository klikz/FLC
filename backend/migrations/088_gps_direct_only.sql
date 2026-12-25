-- GPS endi faqat to'g'ridan-to'g'ri (GT06 TCP) keladi: IOPGPS olib tashlandi.
-- Eski (IOPGPS aralash) tarix tozalanadi, yozish yangidan boshlanadi.
TRUNCATE gps_points, gps_alarms, gps_devices RESTART IDENTITY;

ALTER TABLE gps_points ALTER COLUMN source SET DEFAULT 'tcp';

-- Paketdan parse qilinadigan, ilgari saqlanmagan maydonlar.
ALTER TABLE gps_points
    ADD COLUMN IF NOT EXISTS mcc        INT,
    ADD COLUMN IF NOT EXISTS mnc        INT,
    ADD COLUMN IF NOT EXISTS lac        INT,
    ADD COLUMN IF NOT EXISTS cell_id    BIGINT,
    ADD COLUMN IF NOT EXISTS mileage_m  BIGINT,
    ADD COLUMN IF NOT EXISTS retransmit BOOLEAN;

-- Heartbeat/alarm holatining tarixi (gps_devices da faqat oxirgi qiymat turadi).
CREATE TABLE IF NOT EXISTS gps_status_log (
    id            BIGSERIAL PRIMARY KEY,
    imei          TEXT NOT NULL,
    terminal_info SMALLINT,
    voltage_level SMALLINT,
    ext_voltage   NUMERIC(5,1),
    gsm_signal    SMALLINT,
    acc           BOOLEAN,
    alarm_code    SMALLINT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gps_status_log_imei_created_idx ON gps_status_log (imei, created_at);
