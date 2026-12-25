-- GT06 (WanWay) TCP server orqali keladigan to'liq GPS ma'lumotlari.
ALTER TABLE gps_points
    ADD COLUMN IF NOT EXISTS device_time TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS speed       SMALLINT,
    ADD COLUMN IF NOT EXISTS course      SMALLINT,
    ADD COLUMN IF NOT EXISTS satellites  SMALLINT,
    ADD COLUMN IF NOT EXISTS acc         BOOLEAN,
    ADD COLUMN IF NOT EXISTS source      TEXT NOT NULL DEFAULT 'iopgps';

CREATE TABLE IF NOT EXISTS gps_devices (
    imei          TEXT PRIMARY KEY,
    first_seen    TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_seen     TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_login    TIMESTAMPTZ,
    remote_addr   TEXT,
    last_lat      DOUBLE PRECISION,
    last_lng      DOUBLE PRECISION,
    last_speed    SMALLINT,
    last_fix_at   TIMESTAMPTZ,
    acc           BOOLEAN,
    terminal_info SMALLINT,
    voltage_level SMALLINT,
    ext_voltage   NUMERIC(5,1),
    gsm_signal    SMALLINT,
    last_alarm    TEXT,
    last_alarm_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS gps_alarms (
    id            BIGSERIAL PRIMARY KEY,
    imei          TEXT NOT NULL,
    alarm         TEXT NOT NULL,
    alarm_code    SMALLINT NOT NULL,
    terminal_info SMALLINT,
    lat           DOUBLE PRECISION,
    lng           DOUBLE PRECISION,
    device_time   TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gps_alarms_imei_created_idx ON gps_alarms (imei, created_at);
