package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"logistics-backend/internal/models"
)

var (
	ErrTruckExists        = errors.New("truck already exists")
	ErrTruckPlateDeleted  = errors.New("truck plate belongs to deleted truck")
	ErrTruckNotFound      = errors.New("truck not found")
	ErrTruckRequired      = errors.New("truck required")
	ErrInvalidTruck       = errors.New("invalid truck")
	ErrInvalidTripKind    = errors.New("invalid trip kind")
	ErrInvalidTripRating  = errors.New("invalid trip rating")
	ErrTripNotArrived     = errors.New("trip not arrived")
	ErrInvalidTripArrival = errors.New("invalid trip arrival")
)

const truckTripMaxRows = 2000

// NormalizePlateNumber: katta harf, ortiqcha bo'shliqlarsiz (ko'rinish uchun).
func NormalizePlateNumber(value string) string {
	return strings.ToUpper(strings.Join(strings.Fields(value), " "))
}

// plateKey solishtirish kaliti: bo'shliqsiz ("01 A 123 BC" = "01A123BC").
func plateKey(value string) string {
	return strings.ToUpper(strings.Join(strings.Fields(value), ""))
}

// plateKeySQL — trucks_plate_key_uidx indeksi bilan bir xil ifoda.
const plateKeySQL = `UPPER(regexp_replace(plate_number, '\s', '', 'g'))`

func normalizeTruckRequest(request models.SaveTruckRequest) (models.SaveTruckRequest, error) {
	request.PlateNumber = NormalizePlateNumber(request.PlateNumber)
	request.DriverName = strings.TrimSpace(request.DriverName)
	request.DriverPhone = strings.TrimSpace(request.DriverPhone)
	request.TruckModel = strings.TrimSpace(request.TruckModel)
	request.Note = strings.TrimSpace(request.Note)
	if request.PlateNumber == "" || request.DriverName == "" {
		return request, ErrInvalidTruck
	}
	return request, nil
}

const truckSelectColumns = `
	tr.id, tr.plate_number, tr.driver_name, tr.driver_phone, tr.truck_model, tr.note,
	tr.created_at, tr.updated_at,
	COALESCE(st.avg_rating, 0), COALESCE(st.rated_trips, 0), COALESCE(st.trip_count, 0)`

const truckStatsJoin = `
	LEFT JOIN LATERAL (
		SELECT AVG(x.rating)::float8 AS avg_rating,
		       COUNT(x.rating)::int AS rated_trips,
		       COUNT(*)::int AS trip_count
		FROM (
			SELECT rating FROM trackings WHERE truck_id = tr.id
			UNION ALL
			SELECT rating FROM warehouse_transfers WHERE truck_id = tr.id
		) x
	) st ON TRUE`

func scanTruck(scanner interface{ Scan(...any) error }) (models.Truck, error) {
	var item models.Truck
	var createdAt, updatedAt time.Time
	if err := scanner.Scan(
		&item.ID, &item.PlateNumber, &item.DriverName, &item.DriverPhone, &item.TruckModel, &item.Note,
		&createdAt, &updatedAt,
		&item.AvgRating, &item.RatedTrips, &item.TripCount,
	); err != nil {
		return item, err
	}
	item.CreatedAt = createdAt.Format(time.RFC3339)
	item.UpdatedAt = updatedAt.Format(time.RFC3339)
	return item, nil
}

func (r *Repo) ListTrucks(ctx context.Context) ([]models.Truck, error) {
	rows, err := r.store.db.QueryContext(
		ctx,
		`SELECT `+truckSelectColumns+`
		 FROM trucks tr`+truckStatsJoin+`
		 WHERE tr.deleted_at IS NULL
		 ORDER BY tr.plate_number`,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	items := make([]models.Truck, 0)
	for rows.Next() {
		item, err := scanTruck(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

// GetTruck faqat o'chirilmagan furani qaytaradi.
func (r *Repo) GetTruck(ctx context.Context, id int64) (models.Truck, error) {
	item, err := scanTruck(r.store.db.QueryRowContext(
		ctx,
		`SELECT `+truckSelectColumns+`
		 FROM trucks tr`+truckStatsJoin+`
		 WHERE tr.id = $1 AND tr.deleted_at IS NULL`,
		id,
	))
	if errors.Is(err, sql.ErrNoRows) {
		return item, ErrTruckNotFound
	}
	return item, err
}

// CreateTruck: shu nomer o'chirilgan bo'lsa yangi qator ochilmaydi — eski yozuv tiklanadi,
// shunda avvalgi tashishlar va baholar shu furada qoladi.
func (r *Repo) CreateTruck(ctx context.Context, request models.SaveTruckRequest, createdBy int64) (models.Truck, error) {
	request, err := normalizeTruckRequest(request)
	if err != nil {
		return models.Truck{}, err
	}

	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return models.Truck{}, err
	}
	defer tx.Rollback()

	var existingID int64
	var deleted bool
	err = tx.QueryRowContext(
		ctx,
		`SELECT id, deleted_at IS NOT NULL
		 FROM trucks
		 WHERE `+plateKeySQL+` = $1
		 FOR UPDATE`,
		plateKey(request.PlateNumber),
	).Scan(&existingID, &deleted)
	restored := false
	switch {
	case err == nil && !deleted:
		return models.Truck{}, ErrTruckExists
	case err == nil && deleted:
		if _, err := tx.ExecContext(
			ctx,
			`UPDATE trucks
			 SET plate_number = $2, driver_name = $3, driver_phone = $4, truck_model = $5, note = $6,
			     deleted_at = NULL, updated_at = NOW()
			 WHERE id = $1`,
			existingID, request.PlateNumber, request.DriverName, request.DriverPhone, request.TruckModel, request.Note,
		); err != nil {
			return models.Truck{}, err
		}
		restored = true
	case errors.Is(err, sql.ErrNoRows):
		if err := tx.QueryRowContext(
			ctx,
			`INSERT INTO trucks (plate_number, driver_name, driver_phone, truck_model, note, created_by)
			 VALUES ($1, $2, $3, $4, $5, NULLIF($6, 0))
			 RETURNING id`,
			request.PlateNumber, request.DriverName, request.DriverPhone, request.TruckModel, request.Note, createdBy,
		).Scan(&existingID); err != nil {
			if isUniqueViolation(err) {
				return models.Truck{}, ErrTruckExists
			}
			return models.Truck{}, err
		}
	default:
		return models.Truck{}, err
	}

	if err := tx.Commit(); err != nil {
		return models.Truck{}, err
	}
	item, err := r.GetTruck(ctx, existingID)
	item.Restored = restored
	return item, err
}

func (r *Repo) UpdateTruck(ctx context.Context, id int64, request models.SaveTruckRequest) (models.Truck, error) {
	request, err := normalizeTruckRequest(request)
	if err != nil {
		return models.Truck{}, err
	}

	var otherID int64
	var otherDeleted bool
	err = r.store.db.QueryRowContext(
		ctx,
		`SELECT id, deleted_at IS NOT NULL
		 FROM trucks
		 WHERE `+plateKeySQL+` = $1 AND id <> $2`,
		plateKey(request.PlateNumber), id,
	).Scan(&otherID, &otherDeleted)
	if err == nil {
		if otherDeleted {
			return models.Truck{}, ErrTruckPlateDeleted
		}
		return models.Truck{}, ErrTruckExists
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return models.Truck{}, err
	}

	result, err := r.store.db.ExecContext(
		ctx,
		`UPDATE trucks
		 SET plate_number = $2, driver_name = $3, driver_phone = $4, truck_model = $5, note = $6,
		     updated_at = NOW()
		 WHERE id = $1 AND deleted_at IS NULL`,
		id, request.PlateNumber, request.DriverName, request.DriverPhone, request.TruckModel, request.Note,
	)
	if err != nil {
		if isUniqueViolation(err) {
			return models.Truck{}, ErrTruckExists
		}
		return models.Truck{}, err
	}
	if affected, err := result.RowsAffected(); err != nil {
		return models.Truck{}, err
	} else if affected == 0 {
		return models.Truck{}, ErrTruckNotFound
	}
	return r.GetTruck(ctx, id)
}

func (r *Repo) DeleteTruck(ctx context.Context, id int64) error {
	result, err := r.store.db.ExecContext(
		ctx,
		`UPDATE trucks SET deleted_at = NOW(), updated_at = NOW()
		 WHERE id = $1 AND deleted_at IS NULL`,
		id,
	)
	if err != nil {
		return err
	}
	affected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if affected == 0 {
		return ErrTruckNotFound
	}
	return nil
}

// TruckExists o'chirilganlarni ham hisobga oladi (fayllar tarix uchun saqlanadi).
func (r *Repo) TruckExists(ctx context.Context, id int64) (bool, error) {
	var exists bool
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT EXISTS (SELECT 1 FROM trucks WHERE id = $1 AND deleted_at IS NULL)`,
		id,
	).Scan(&exists)
	return exists, err
}

func isUniqueViolation(err error) bool {
	if err == nil {
		return false
	}
	text := err.Error()
	return strings.Contains(text, "duplicate") || strings.Contains(text, "unique")
}

// buildTruckTripsQuery tracking va transfer tashishlarini bitta ro'yxatga yig'adi.
// Haydovchi ismi/telefoni furaning joriy ma'lumotidan olinadi (fura tahrirlansa hisobot ham yangilanadi);
// fura bog'lanmagan eski tashishlarda — tashishga yozilgan qiymat.
func buildTruckTripsQuery(filter models.TruckTripFilter) (string, []any) {
	base := `
		SELECT 'tracking' AS kind, t.id, COALESCE(t.truck_id, 0) AS truck_id,
		       COALESCE(NULLIF(btrim(tr.plate_number), ''), t.car_number) AS plate_number,
		       COALESCE(NULLIF(btrim(tr.driver_name), ''), t.driver_name, '') AS driver_name,
		       COALESCE(NULLIF(btrim(tr.driver_phone), ''), t.driver_phone, '') AS driver_phone,
		       'Xitoy' AS from_name, COALESCE(w.name, '') AS to_name, COALESCE(a.name, '') AS agent_name,
		       t.loading_date, t.expected_arrival_date, t.arrived_at,
		       t.agent_amount_usd AS amount_usd, t.agent_amount_cny AS amount_cny, t.agent_currency AS currency,
		       t.rating, t.rating_comment, COALESCE(u.username, '') AS rated_by_username, t.rated_at
		FROM trackings t
		LEFT JOIN trucks tr ON tr.id = t.truck_id
		LEFT JOIN warehouses w ON w.id = t.warehouse_id
		LEFT JOIN agents a ON a.id = t.agent_id
		LEFT JOIN users u ON u.id = t.rated_by
		UNION ALL
		SELECT 'transfer', t.id, COALESCE(t.truck_id, 0),
		       COALESCE(NULLIF(btrim(tr.plate_number), ''), t.car_number),
		       COALESCE(NULLIF(btrim(tr.driver_name), ''), t.driver_name, ''),
		       COALESCE(NULLIF(btrim(tr.driver_phone), ''), t.driver_phone, ''),
		       COALESCE(fw.name, ''), COALESCE(tw.name, ''), COALESCE(a.name, ''),
		       t.loading_date, t.expected_arrival_date, t.arrived_at,
		       t.agent_amount_usd, t.agent_amount_cny, t.agent_currency,
		       t.rating, t.rating_comment, COALESCE(u.username, ''), t.rated_at
		FROM warehouse_transfers t
		LEFT JOIN trucks tr ON tr.id = t.truck_id
		LEFT JOIN warehouses fw ON fw.id = t.from_warehouse_id
		LEFT JOIN warehouses tw ON tw.id = t.to_warehouse_id
		LEFT JOIN agents a ON a.id = t.agent_id
		LEFT JOIN users u ON u.id = t.rated_by`

	conditions := make([]string, 0, 5)
	args := make([]any, 0, 5)
	add := func(condition string, value any) {
		args = append(args, value)
		conditions = append(conditions, fmt.Sprintf(condition, len(args)))
	}
	if filter.DateFrom != "" {
		add("x.loading_date >= $%d::date", filter.DateFrom)
	}
	if filter.DateTo != "" {
		add("x.loading_date <= $%d::date", filter.DateTo)
	}
	if filter.TruckID > 0 {
		add("x.truck_id = $%d", filter.TruckID)
	}
	if filter.DriverName != "" {
		add("x.driver_name ILIKE '%%' || $%d || '%%'", filter.DriverName)
	}
	switch filter.Rated {
	case "yes":
		conditions = append(conditions, "x.rating IS NOT NULL")
	case "no":
		conditions = append(conditions, "x.rating IS NULL")
	}

	query := "SELECT * FROM (" + base + ") x"
	if len(conditions) > 0 {
		query += " WHERE " + strings.Join(conditions, " AND ")
	}
	query += fmt.Sprintf(" ORDER BY x.loading_date DESC, x.kind, x.id DESC LIMIT %d", truckTripMaxRows)
	return query, args
}

func (r *Repo) ListTruckTrips(ctx context.Context, filter models.TruckTripFilter) ([]models.TruckTrip, models.TruckTripSummary, error) {
	var summary models.TruckTripSummary
	query, args := buildTruckTripsQuery(filter)
	rows, err := r.store.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, summary, err
	}
	defer rows.Close()

	items := make([]models.TruckTrip, 0)
	ratingSum := 0
	for rows.Next() {
		var item models.TruckTrip
		var loadingDate time.Time
		var expected sql.NullTime
		var arrived sql.NullTime
		var rating sql.NullInt64
		var ratedAt sql.NullTime
		if err := rows.Scan(
			&item.Kind, &item.ID, &item.TruckID, &item.PlateNumber, &item.DriverName, &item.DriverPhone,
			&item.FromName, &item.ToName, &item.AgentName,
			&loadingDate, &expected, &arrived,
			&item.AmountUSD, &item.AmountCNY, &item.Currency,
			&rating, &item.RatingComment, &item.RatedByUsername, &ratedAt,
		); err != nil {
			return nil, summary, err
		}
		item.LoadingDate = loadingDate.Format("2006-01-02")
		if expected.Valid {
			item.ExpectedArrivalDate = expected.Time.Format("2006-01-02")
		}
		if arrived.Valid {
			item.ArrivedAt = arrived.Time.Format(time.RFC3339)
		}
		if rating.Valid {
			item.Rating = int(rating.Int64)
			ratingSum += item.Rating
			summary.RatedCount++
		}
		if ratedAt.Valid {
			item.RatedAt = ratedAt.Time.Format(time.RFC3339)
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, summary, err
	}
	summary.TripCount = len(items)
	summary.UnratedCount = summary.TripCount - summary.RatedCount
	if summary.RatedCount > 0 {
		summary.AvgRating = float64(ratingSum) / float64(summary.RatedCount)
	}
	return items, summary, nil
}

func tripTable(kind string) (string, error) {
	switch kind {
	case models.TruckTripKindTracking:
		return "trackings", nil
	case models.TruckTripKindTransfer:
		return "warehouse_transfers", nil
	}
	return "", ErrInvalidTripKind
}

// RateTrip: baho faqat yetib borgan (arrived_at bor) tashishga qo'yiladi; izoh istalgan vaqtda.
func (r *Repo) RateTrip(ctx context.Context, kind string, id int64, request models.RateTripRequest, ratedBy int64) error {
	table, err := tripTable(kind)
	if err != nil {
		return err
	}
	if request.Rating == nil && request.Comment == nil {
		return ErrInvalidTripRating
	}

	tx, err := r.store.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var arrived bool
	if err := tx.QueryRowContext(
		ctx,
		`SELECT arrived_at IS NOT NULL FROM `+table+` WHERE id = $1 FOR UPDATE`,
		id,
	).Scan(&arrived); err != nil {
		return err
	}

	if request.Rating != nil {
		rating := *request.Rating
		if rating < 0 || rating > 5 {
			return ErrInvalidTripRating
		}
		if rating > 0 && !arrived {
			return ErrTripNotArrived
		}
		if _, err := tx.ExecContext(
			ctx,
			`UPDATE `+table+`
			 SET rating = NULLIF($2, 0)::smallint,
			     rated_by = CASE WHEN $2 = 0 THEN NULL ELSE NULLIF($3, 0) END,
			     rated_at = CASE WHEN $2 = 0 THEN NULL ELSE NOW() END
			 WHERE id = $1`,
			id, rating, ratedBy,
		); err != nil {
			return err
		}
	}
	if request.Comment != nil {
		if _, err := tx.ExecContext(
			ctx,
			`UPDATE `+table+` SET rating_comment = $2 WHERE id = $1`,
			id, strings.TrimSpace(*request.Comment),
		); err != nil {
			return err
		}
	}
	return tx.Commit()
}

// UpdateTripArrival haqiqiy yetib borish sanasini qo'lda tuzatadi; bo'sh qiymat — tozalaydi
// (baho ham olib tashlanadi, chunki baho faqat yetib borganlarga).
func (r *Repo) UpdateTripArrival(ctx context.Context, kind string, id int64, arrivedAt string) error {
	table, err := tripTable(kind)
	if err != nil {
		return err
	}
	arrivedAt = strings.TrimSpace(arrivedAt)
	var value sql.NullTime
	if arrivedAt != "" {
		parsed, err := time.Parse("2006-01-02", arrivedAt)
		if err != nil {
			return ErrInvalidTripArrival
		}
		value = sql.NullTime{Time: parsed, Valid: true}
	}

	var query string
	if value.Valid {
		query = `UPDATE ` + table + ` SET arrived_at = $2::date WHERE id = $1 AND $2::date >= loading_date`
	} else {
		query = `UPDATE ` + table + ` SET arrived_at = NULL, rating = NULL, rated_by = NULL, rated_at = NULL
		         WHERE id = $1 AND $2::date IS NULL`
	}
	result, err := r.store.db.ExecContext(ctx, query, id, value)
	if err != nil {
		return err
	}
	affected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if affected == 0 {
		var exists bool
		if err := r.store.db.QueryRowContext(
			ctx,
			`SELECT EXISTS (SELECT 1 FROM `+table+` WHERE id = $1)`,
			id,
		).Scan(&exists); err != nil {
			return err
		}
		if !exists {
			return sql.ErrNoRows
		}
		return ErrInvalidTripArrival
	}
	return nil
}

// markTripArrivedTx birinchi qabul paytida haqiqiy yetib borish vaqtini belgilaydi.
func markTripArrivedTx(ctx context.Context, tx *sql.Tx, kind string, id int64) error {
	table, err := tripTable(kind)
	if err != nil {
		return err
	}
	_, err = tx.ExecContext(
		ctx,
		`UPDATE `+table+` SET arrived_at = NOW() WHERE id = $1 AND arrived_at IS NULL`,
		id,
	)
	if err != nil {
		return err
	}
	// Yuk yetib keldi: reysga biriktirilgan GPS endi zayavka uchun yozilmaydi.
	return endGpsAssignmentsTx(ctx, tx, kind, id)
}

// ResolveTruck tashish yaratishda furani tekshirib nomer/haydovchini qaytaradi.
func (r *Repo) ResolveTruck(ctx context.Context, id int64) (models.Truck, error) {
	if id <= 0 {
		return models.Truck{}, ErrTruckRequired
	}
	var item models.Truck
	err := r.store.db.QueryRowContext(
		ctx,
		`SELECT id, plate_number, driver_name, driver_phone
		 FROM trucks WHERE id = $1 AND deleted_at IS NULL`,
		id,
	).Scan(&item.ID, &item.PlateNumber, &item.DriverName, &item.DriverPhone)
	if errors.Is(err, sql.ErrNoRows) {
		return item, ErrTruckNotFound
	}
	return item, err
}
