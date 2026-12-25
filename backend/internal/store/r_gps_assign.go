package store

import (
	"context"
	"database/sql"
	"errors"
	"strconv"
	"strings"

	"logistics-backend/internal/models"
)

// ErrGpsDeviceNotFound — tanlangan GPS qurilma bazada (gps_devices) yo'q.
var ErrGpsDeviceNotFound = errors.New("gps device not found")

// gpsTrackMaxPoints — bitta biriktirish uchun qaytariladigan nuqtalar chegarasi.
const gpsTrackMaxPoints = 50000

// tripZayavkasSQL reysdagi yuklar tegishli zayavkalarni qaytaradi.
func tripZayavkasSQL(kind string) (string, error) {
	switch kind {
	case models.TruckTripKindTracking:
		return `SELECT c.zayavka_id FROM tracking_cargo_items tci
			JOIN zayavka_cargo_items c ON c.id = tci.cargo_item_id
			WHERE tci.tracking_id = $1
			UNION
			SELECT zayavka_id FROM trackings WHERE id = $1 AND zayavka_id IS NOT NULL`, nil
	case models.TruckTripKindTransfer:
		return `SELECT DISTINCT zayavka_id FROM warehouse_transfer_lines
			WHERE transfer_id = $1 AND zayavka_id IS NOT NULL`, nil
	}
	return "", ErrInvalidTripKind
}

// ensureGpsDeviceTx qurilma bazada borligini tekshiradi.
func ensureGpsDeviceTx(ctx context.Context, tx *sql.Tx, imei string) error {
	var ok bool
	if err := tx.QueryRowContext(ctx, `SELECT EXISTS (SELECT 1 FROM gps_devices WHERE imei = $1)`, imei).Scan(&ok); err != nil {
		return err
	}
	if !ok {
		return ErrGpsDeviceNotFound
	}
	return nil
}

// startGpsAssignmentTx qurilmani reysga biriktiradi: shu qurilmaning boshqa ochiq biriktirishi
// yopiladi, yangisi reys zayavkalari bilan ochiladi. imei bo'sh bo'lsa hech narsa qilmaydi.
func startGpsAssignmentTx(ctx context.Context, tx *sql.Tx, imei, kind string, tripID int64) error {
	imei = strings.TrimSpace(imei)
	if imei == "" {
		return nil
	}
	zayavkaSQL, err := tripZayavkasSQL(kind)
	if err != nil {
		return err
	}
	if err := ensureGpsDeviceTx(ctx, tx, imei); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx,
		`UPDATE gps_assignments SET ended_at = now() WHERE imei = $1 AND ended_at IS NULL`, imei); err != nil {
		return err
	}
	var id int64
	if err := tx.QueryRowContext(ctx,
		`INSERT INTO gps_assignments (imei, trip_kind, trip_id) VALUES ($1, $2, $3) RETURNING id`,
		imei, kind, tripID).Scan(&id); err != nil {
		return err
	}
	_, err = tx.ExecContext(ctx,
		`INSERT INTO gps_assignment_zayavkas (assignment_id, zayavka_id)
		 SELECT $2, z.zayavka_id FROM (`+zayavkaSQL+`) z
		 ON CONFLICT DO NOTHING`, tripID, id)
	return err
}

// endGpsAssignmentsTx reysning ochiq biriktirishlarini yopadi (yuk yetib kelganda).
func endGpsAssignmentsTx(ctx context.Context, tx *sql.Tx, kind string, tripID int64) error {
	_, err := tx.ExecContext(ctx,
		`UPDATE gps_assignments SET ended_at = now()
		 WHERE trip_kind = $1 AND trip_id = $2 AND ended_at IS NULL`, kind, tripID)
	return err
}

// syncGpsAssignmentTx reys tahrirlanganda (yetib kelmagan reys) GPS biriktirishini yangilaydi:
// qurilma o'zgarsa eski biriktirish yopilib yangisi ochiladi, o'zgarmasa zayavka bog'lanishlari
// reysdagi hozirgi yuklarga moslanadi.
func syncGpsAssignmentTx(ctx context.Context, tx *sql.Tx, kind string, tripID int64, oldIMEI, newIMEI string) error {
	oldIMEI, newIMEI = strings.TrimSpace(oldIMEI), strings.TrimSpace(newIMEI)
	if oldIMEI != newIMEI {
		if err := endGpsAssignmentsTx(ctx, tx, kind, tripID); err != nil {
			return err
		}
		return startGpsAssignmentTx(ctx, tx, newIMEI, kind, tripID)
	}
	if newIMEI == "" {
		return nil
	}
	zayavkaSQL, err := tripZayavkasSQL(kind)
	if err != nil {
		return err
	}
	var id int64
	err = tx.QueryRowContext(ctx,
		`SELECT id FROM gps_assignments WHERE trip_kind = $1 AND trip_id = $2 AND ended_at IS NULL`,
		kind, tripID).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM gps_assignment_zayavkas WHERE assignment_id = $1`, id); err != nil {
		return err
	}
	_, err = tx.ExecContext(ctx,
		`INSERT INTO gps_assignment_zayavkas (assignment_id, zayavka_id)
		 SELECT $2, z.zayavka_id FROM (`+zayavkaSQL+`) z
		 ON CONFLICT DO NOTHING`, tripID, id)
	return err
}

const gpsAssignmentSelect = `
	SELECT a.id, a.imei, a.trip_kind, a.trip_id,
		COALESCE(t.car_number, w.car_number, '') AS car_number,
		a.started_at, a.ended_at,
		COALESCE(string_agg(z.id::text, ',' ORDER BY z.id), '') AS zayavka_ids,
		COALESCE(string_agg(COALESCE(NULLIF(z.general_name, ''), '#' || z.id::text), E'\x1f' ORDER BY z.id), '') AS zayavka_names
	FROM gps_assignments a
	LEFT JOIN trackings t ON a.trip_kind = 'tracking' AND t.id = a.trip_id
	LEFT JOIN warehouse_transfers w ON a.trip_kind = 'transfer' AND w.id = a.trip_id
	LEFT JOIN gps_assignment_zayavkas az ON az.assignment_id = a.id
	LEFT JOIN zayavkas z ON z.id = az.zayavka_id`

const gpsAssignmentGroup = ` GROUP BY a.id, t.car_number, w.car_number`

func scanGpsAssignments(rows *sql.Rows) ([]models.GpsAssignment, error) {
	defer rows.Close()
	items := []models.GpsAssignment{}
	for rows.Next() {
		var a models.GpsAssignment
		var ids, names string
		if err := rows.Scan(&a.ID, &a.IMEI, &a.TripKind, &a.TripID, &a.CarNumber, &a.StartedAt, &a.EndedAt,
			&ids, &names); err != nil {
			return nil, err
		}
		a.ZayavkaIDs = []int64{}
		a.ZayavkaNames = []string{}
		if ids != "" {
			for _, v := range strings.Split(ids, ",") {
				id, err := strconv.ParseInt(v, 10, 64)
				if err != nil {
					return nil, err
				}
				a.ZayavkaIDs = append(a.ZayavkaIDs, id)
			}
			a.ZayavkaNames = strings.Split(names, "\x1f")
		}
		items = append(items, a)
	}
	return items, rows.Err()
}

// ListOpenGpsAssignments hozir ochiq biriktirishlarni qurilma IMEI bo'yicha qaytaradi.
func (r *Repo) ListOpenGpsAssignments(ctx context.Context) (map[string]models.GpsAssignment, error) {
	rows, err := r.store.db.QueryContext(ctx, gpsAssignmentSelect+` WHERE a.ended_at IS NULL`+gpsAssignmentGroup)
	if err != nil {
		return nil, err
	}
	items, err := scanGpsAssignments(rows)
	if err != nil {
		return nil, err
	}
	out := make(map[string]models.GpsAssignment, len(items))
	for _, a := range items {
		out[a.IMEI] = a
	}
	return out, nil
}

// ListZayavkaGpsTracks zayavkaga biriktirilgan qurilmalar yo'lini (nuqtalari bilan) qaytaradi.
func (r *Repo) ListZayavkaGpsTracks(ctx context.Context, zayavkaID int64) ([]models.GpsAssignment, error) {
	rows, err := r.store.db.QueryContext(ctx, gpsAssignmentSelect+`
		WHERE a.id IN (SELECT assignment_id FROM gps_assignment_zayavkas WHERE zayavka_id = $1)`+
		gpsAssignmentGroup+` ORDER BY a.started_at, a.id`, zayavkaID)
	if err != nil {
		return nil, err
	}
	items, err := scanGpsAssignments(rows)
	if err != nil {
		return nil, err
	}
	for i := range items {
		points, err := r.listGpsTrackPoints(ctx, items[i].ID)
		if err != nil {
			return nil, err
		}
		items[i].Points = points
	}
	return items, nil
}

// ListTrackingGpsTracks trackingga biriktirilgan GPS qurilmalar yo'lini (nuqtalari bilan) qaytaradi.
func (r *Repo) ListTrackingGpsTracks(ctx context.Context, trackingID int64) ([]models.GpsAssignment, error) {
	rows, err := r.store.db.QueryContext(ctx, gpsAssignmentSelect+`
		WHERE a.trip_kind = $1 AND a.trip_id = $2`+
		gpsAssignmentGroup+` ORDER BY a.started_at, a.id`, models.TruckTripKindTracking, trackingID)
	if err != nil {
		return nil, err
	}
	items, err := scanGpsAssignments(rows)
	if err != nil {
		return nil, err
	}
	for i := range items {
		points, err := r.listGpsTrackPoints(ctx, items[i].ID)
		if err != nil {
			return nil, err
		}
		items[i].Points = points
	}
	return items, nil
}

func (r *Repo) listGpsTrackPoints(ctx context.Context, assignmentID int64) ([]models.GpsTrackPoint, error) {
	rows, err := r.store.db.QueryContext(ctx, `
		SELECT lat, lng, speed, device_time FROM (
			SELECT id, lat, lng, speed::int AS speed, device_time FROM gps_track_points
			WHERE assignment_id = $1 ORDER BY device_time DESC, id DESC LIMIT $2
		) t ORDER BY device_time, id`, assignmentID, gpsTrackMaxPoints)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := []models.GpsTrackPoint{}
	for rows.Next() {
		var p models.GpsTrackPoint
		if err := rows.Scan(&p.Lat, &p.Lng, &p.Speed, &p.RecordedAt); err != nil {
			return nil, err
		}
		items = append(items, p)
	}
	return items, rows.Err()
}
