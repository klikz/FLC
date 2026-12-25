package store

import (
	"context"
	"database/sql"
	"errors"

	"logistics-backend/internal/models"
)

// SaveGpsTcpPoint GT06 serveridan kelgan nuqta bilan qurilmaning oxirgi joylashuvini yangilaydi.
// Tarix saqlanmaydi: nuqta faqat qurilma ochiq reysga (gps_assignments) biriktirilgan bo'lsa
// gps_track_points ga yoziladi. Oxirgi nuqta bilan bir xil koordinata takrorlanmaydi.
func (r *Repo) SaveGpsTcpPoint(ctx context.Context, p models.GpsTcpPoint) error {
	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if _, err := tx.ExecContext(ctx, `
		INSERT INTO gps_track_points (assignment_id, lat, lng, speed, course, device_time)
		SELECT a.id, $2::double precision, $3::double precision, $4, $5, $6
		FROM gps_assignments a
		WHERE a.imei = $1 AND a.ended_at IS NULL
			AND NOT EXISTS (
				SELECT 1 FROM (
					SELECT lat, lng FROM gps_track_points WHERE assignment_id = a.id
					ORDER BY device_time DESC, id DESC LIMIT 1
				) last
				WHERE last.lat = $2::double precision AND last.lng = $3::double precision
			)`, p.IMEI, p.Lat, p.Lng, p.Speed, p.Course, p.DeviceTime); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `
		INSERT INTO gps_devices (imei, last_lat, last_lng, last_speed, last_fix_at, acc)
		VALUES ($1, $2, $3, $4, $5, $6)
		ON CONFLICT (imei) DO UPDATE SET
			last_seen = now(),
			last_lat = CASE WHEN gps_devices.last_fix_at IS NULL OR gps_devices.last_fix_at <= EXCLUDED.last_fix_at
				THEN EXCLUDED.last_lat ELSE gps_devices.last_lat END,
			last_lng = CASE WHEN gps_devices.last_fix_at IS NULL OR gps_devices.last_fix_at <= EXCLUDED.last_fix_at
				THEN EXCLUDED.last_lng ELSE gps_devices.last_lng END,
			last_speed = CASE WHEN gps_devices.last_fix_at IS NULL OR gps_devices.last_fix_at <= EXCLUDED.last_fix_at
				THEN EXCLUDED.last_speed ELSE gps_devices.last_speed END,
			last_fix_at = GREATEST(gps_devices.last_fix_at, EXCLUDED.last_fix_at),
			acc = COALESCE(EXCLUDED.acc, gps_devices.acc)`,
		p.IMEI, p.Lat, p.Lng, p.Speed, p.DeviceTime, p.ACC); err != nil {
		return err
	}
	return tx.Commit()
}

// TouchGpsDevice qurilma ulanganini (login) yoki shunchaki faolligini qayd etadi.
func (r *Repo) TouchGpsDevice(ctx context.Context, imei, remoteAddr string, login bool) error {
	_, err := r.store.db.ExecContext(ctx, `
		INSERT INTO gps_devices (imei, remote_addr, last_login)
		VALUES ($1, NULLIF($2, ''), CASE WHEN $3 THEN now() END)
		ON CONFLICT (imei) DO UPDATE SET
			last_seen = now(),
			remote_addr = COALESCE(EXCLUDED.remote_addr, gps_devices.remote_addr),
			last_login = COALESCE(EXCLUDED.last_login, gps_devices.last_login)`,
		imei, remoteAddr, login)
	return err
}

// UpdateGpsDeviceStatus heartbeat/alarm dagi holatni qurilmaga yozadi (faqat oxirgi holat).
func (r *Repo) UpdateGpsDeviceStatus(ctx context.Context, imei string, st models.GpsDeviceStatus) error {
	_, err := r.store.db.ExecContext(ctx, `
		INSERT INTO gps_devices (imei, terminal_info, voltage_level, ext_voltage, gsm_signal, acc)
		VALUES ($1, $2, $3, $4, $5, $6)
		ON CONFLICT (imei) DO UPDATE SET
			last_seen = now(),
			terminal_info = EXCLUDED.terminal_info,
			voltage_level = EXCLUDED.voltage_level,
			ext_voltage = COALESCE(EXCLUDED.ext_voltage, gps_devices.ext_voltage),
			gsm_signal = EXCLUDED.gsm_signal,
			acc = EXCLUDED.acc`,
		imei, st.TerminalInfo, st.VoltageLevel, st.ExtVoltage, st.GSMSignal, st.ACC)
	return err
}

// SaveGpsAlarm qurilmaning oxirgi alarmini yangilaydi (alarm tarixi saqlanmaydi).
func (r *Repo) SaveGpsAlarm(ctx context.Context, a models.GpsAlarm) error {
	_, err := r.store.db.ExecContext(ctx, `
		INSERT INTO gps_devices (imei, last_alarm, last_alarm_at) VALUES ($1, $2, now())
		ON CONFLICT (imei) DO UPDATE SET last_seen = now(), last_alarm = EXCLUDED.last_alarm, last_alarm_at = now()`,
		a.IMEI, a.Alarm)
	return err
}

// ListGpsDevices o'zimizning serverga ulangan qurilmalar ro'yxati.
func (r *Repo) ListGpsDevices(ctx context.Context) ([]models.GpsDevice, error) {
	rows, err := r.store.db.QueryContext(ctx, `
		SELECT imei, first_seen, last_seen, last_login, remote_addr, last_lat, last_lng, last_speed,
			last_fix_at, acc, voltage_level, ext_voltage::double precision, gsm_signal, last_alarm, last_alarm_at
		FROM gps_devices ORDER BY last_seen DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := []models.GpsDevice{}
	for rows.Next() {
		var d models.GpsDevice
		if err := rows.Scan(&d.IMEI, &d.FirstSeen, &d.LastSeen, &d.LastLogin, &d.RemoteAddr, &d.LastLat, &d.LastLng,
			&d.LastSpeed, &d.LastFixAt, &d.ACC, &d.VoltageLevel, &d.ExtVoltage, &d.GSMSignal, &d.LastAlarm,
			&d.LastAlarmAt); err != nil {
			return nil, err
		}
		items = append(items, d)
	}
	return items, rows.Err()
}

// GpsDeviceExists qurilma bazada (gps_devices) bormi.
func (r *Repo) GpsDeviceExists(ctx context.Context, imei string) (bool, error) {
	var ok bool
	err := r.store.db.QueryRowContext(ctx, `SELECT EXISTS (SELECT 1 FROM gps_devices WHERE imei = $1)`, imei).Scan(&ok)
	return ok, err
}

// GetGpsSetting gps_settings dan qiymat o'qiydi (yo'q bo'lsa bo'sh satr).
func (r *Repo) GetGpsSetting(ctx context.Context, key string) (string, error) {
	var v string
	err := r.store.db.QueryRowContext(ctx, `SELECT value FROM gps_settings WHERE key = $1`, key).Scan(&v)
	if errors.Is(err, sql.ErrNoRows) {
		return "", nil
	}
	return v, err
}

// SetGpsSetting gps_settings ga qiymat yozadi.
func (r *Repo) SetGpsSetting(ctx context.Context, key, value string) error {
	_, err := r.store.db.ExecContext(ctx, `
		INSERT INTO gps_settings (key, value) VALUES ($1, $2)
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, key, value)
	return err
}
