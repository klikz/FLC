//go:build integration

package store

import (
	"context"
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"testing"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"

	"logistics-backend/internal/migrations"
	"logistics-backend/internal/models"
)

// Qurilma reysga biriktirilmagan bo'lsa faqat oxirgi holat saqlanadi; biriktirilganda nuqtalar
// gps_track_points ga (takrorsiz) yoziladi, reys tugagach yozish to'xtaydi.
func TestGpsPointsOnlyWhileAssigned(t *testing.T) {
	dsn := os.Getenv("FLC_TEST_DATABASE_DSN")
	if dsn == "" {
		t.Skip("FLC_TEST_DATABASE_DSN is not set")
	}
	db, err := sql.Open("pgx", dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	ctx := context.Background()
	if _, err := db.ExecContext(ctx, `DROP SCHEMA public CASCADE; CREATE SCHEMA public`); err != nil {
		t.Fatalf("reset schema: %v", err)
	}
	if err := migrations.Run(ctx, db, filepath.Join("..", "..", "migrations")); err != nil {
		t.Fatalf("migrations: %v", err)
	}
	repo := New(db).Repo()

	const imei = "864520061107639"
	point := func(lat float64) models.GpsTcpPoint {
		return models.GpsTcpPoint{IMEI: imei, Lat: lat, Lng: 69.2, DeviceTime: time.Now(), Speed: 40}
	}
	count := func() int {
		var n int
		if err := db.QueryRowContext(ctx, `SELECT count(*) FROM gps_track_points`).Scan(&n); err != nil {
			t.Fatal(err)
		}
		return n
	}

	if err := repo.SaveGpsTcpPoint(ctx, point(41.1)); err != nil {
		t.Fatal(err)
	}
	if n := count(); n != 0 {
		t.Fatalf("unassigned device stored %d points", n)
	}
	var lat float64
	if err := db.QueryRowContext(ctx, `SELECT last_lat FROM gps_devices WHERE imei = $1`, imei).Scan(&lat); err != nil || lat != 41.1 {
		t.Fatalf("last_lat = %v, %v", lat, err)
	}

	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := tx.ExecContext(ctx, `INSERT INTO gps_assignments (imei, trip_kind, trip_id) VALUES ($1, 'tracking', 7)`, imei); err != nil {
		t.Fatal(err)
	}
	if err := tx.Commit(); err != nil {
		t.Fatal(err)
	}
	for _, l := range []float64{41.2, 41.2, 41.3} {
		if err := repo.SaveGpsTcpPoint(ctx, point(l)); err != nil {
			t.Fatal(err)
		}
	}
	if n := count(); n != 2 {
		t.Fatalf("assigned points = %d, want 2", n)
	}

	tx, err = db.BeginTx(ctx, nil)
	if err != nil {
		t.Fatal(err)
	}
	if err := endGpsAssignmentsTx(ctx, tx, models.TruckTripKindTracking, 7); err != nil {
		t.Fatal(err)
	}
	if err := tx.Commit(); err != nil {
		t.Fatal(err)
	}
	if err := repo.SaveGpsTcpPoint(ctx, point(41.4)); err != nil {
		t.Fatal(err)
	}
	if n := count(); n != 2 {
		t.Fatalf("points after arrival = %d, want 2", n)
	}
}

// Tracking yaratilganda GPS zayavkaga biriktiriladi, tahrirda qurilma almashadi, yetib kelganda yopiladi.
func TestGpsAssignmentTrackingFlow(t *testing.T) {
	dsn := os.Getenv("FLC_TEST_DATABASE_DSN")
	if dsn == "" {
		t.Skip("FLC_TEST_DATABASE_DSN is not set")
	}
	db, err := sql.Open("pgx", dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	ctx := context.Background()
	if _, err := db.ExecContext(ctx, `DROP SCHEMA public CASCADE; CREATE SCHEMA public`); err != nil {
		t.Fatalf("reset schema: %v", err)
	}
	if err := migrations.Run(ctx, db, filepath.Join("..", "..", "migrations")); err != nil {
		t.Fatalf("migrations: %v", err)
	}
	repo := New(db).Repo()
	q := func(query string, args ...any) int64 {
		t.Helper()
		var id int64
		if err := db.QueryRowContext(ctx, query, args...).Scan(&id); err != nil {
			t.Fatalf("%s: %v", query, err)
		}
		return id
	}
	userID := q(`SELECT id FROM users ORDER BY id LIMIT 1`)
	unitID := q(`INSERT INTO measurement_units (name, short_name) VALUES ('dona', 'd') RETURNING id`)
	agent := q(`INSERT INTO agents (name, agent_type) VALUES ('Agent', 'tracking') RETURNING id`)
	wh := q(`INSERT INTO warehouses (name, warehouse_type) VALUES ('Tashqi', 'tashqi') RETURNING id`)
	zID := q(`INSERT INTO zayavkas (general_name) VALUES ('Z1') RETURNING id`)
	c1 := q(`INSERT INTO zayavka_cargo_items (zayavka_id, name, measurement_unit_id, quantity, weight, volume_m3)
		VALUES ($1, 'yuk1', $2, 10, 1000, 10) RETURNING id`, zID, unitID)

	const imeiA, imeiB = "864520061107639", "864520061091536"
	for _, imei := range []string{imeiA, imeiB} {
		if err := repo.TouchGpsDevice(ctx, imei, "", true); err != nil {
			t.Fatal(err)
		}
	}

	create := models.CreateTrackingRequest{
		ZayavkaID: zID, WarehouseID: wh, AgentID: agent,
		LoadingDate: "2026-11-01", ExpectedArrivalDate: "2026-11-10",
		CarNumber: "01A001AA", GPSDevice: "999",
		CargoItems: []models.TrackingCargoLineInput{{CargoItemID: c1, ShippedQuantity: 10}},
	}
	if _, err := repo.CreateTracking(ctx, create, userID); !errors.Is(err, ErrGpsDeviceNotFound) {
		t.Fatalf("unknown device err = %v", err)
	}
	create.GPSDevice = imeiA
	tr, err := repo.CreateTracking(ctx, create, userID)
	if err != nil {
		t.Fatalf("create: %v", err)
	}

	open, err := repo.ListOpenGpsAssignments(ctx)
	if err != nil {
		t.Fatal(err)
	}
	a, ok := open[imeiA]
	if !ok || a.TripID != tr.ID || len(a.ZayavkaIDs) != 1 || a.ZayavkaIDs[0] != zID || a.ZayavkaNames[0] != "Z1" ||
		a.CarNumber != "01A001AA" {
		t.Fatalf("open assignment = %+v", a)
	}

	for _, lat := range []float64{41.1, 41.2} {
		if err := repo.SaveGpsTcpPoint(ctx, models.GpsTcpPoint{IMEI: imeiA, Lat: lat, Lng: 69.2, DeviceTime: time.Now()}); err != nil {
			t.Fatal(err)
		}
	}

	update := create
	update.GPSDevice = imeiB
	if _, err := repo.UpdateTracking(ctx, tr.ID, update, false, userID); err != nil {
		t.Fatalf("update: %v", err)
	}
	if err := repo.SaveGpsTcpPoint(ctx, models.GpsTcpPoint{IMEI: imeiB, Lat: 41.3, Lng: 69.3, DeviceTime: time.Now()}); err != nil {
		t.Fatal(err)
	}

	tracks, err := repo.ListZayavkaGpsTracks(ctx, zID)
	if err != nil {
		t.Fatal(err)
	}
	if len(tracks) != 2 || tracks[0].IMEI != imeiA || tracks[0].EndedAt == nil || len(tracks[0].Points) != 2 ||
		tracks[1].IMEI != imeiB || tracks[1].EndedAt != nil || len(tracks[1].Points) != 1 {
		t.Fatalf("tracks = %+v", tracks)
	}

	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		t.Fatal(err)
	}
	if err := markTripArrivedTx(ctx, tx, models.TruckTripKindTracking, tr.ID); err != nil {
		t.Fatal(err)
	}
	if err := tx.Commit(); err != nil {
		t.Fatal(err)
	}
	open, err = repo.ListOpenGpsAssignments(ctx)
	if err != nil {
		t.Fatal(err)
	}
	if len(open) != 0 {
		t.Fatalf("assignments still open after arrival: %+v", open)
	}
}
