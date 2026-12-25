package store

import (
	"context"
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"testing"

	_ "github.com/jackc/pgx/v5/stdlib"

	"logistics-backend/internal/migrations"
	"logistics-backend/internal/models"
)

func TestAcceptWarehouseKirimOverReceipt(t *testing.T) {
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
	addCargo := func(name string, quantity float64) int64 {
		return q(`INSERT INTO zayavka_cargo_items (zayavka_id, name, measurement_unit_id, quantity, weight, volume_m3)
			VALUES ($1, $2, $3, $4, 100, 1) RETURNING id`, zID, name, unitID, quantity)
	}
	c1 := addCargo("yuk1", 10)
	c2 := addCargo("yuk2", 4)

	if _, err := repo.CreateTracking(ctx, models.CreateTrackingRequest{
		ZayavkaID: zID, WarehouseID: wh, AgentID: agent,
		LoadingDate: "2026-11-01", ExpectedArrivalDate: "2026-11-10", CarNumber: "01A001AA",
		CargoItems: []models.TrackingCargoLineInput{
			{CargoItemID: c1, ShippedQuantity: 10},
			{CargoItemID: c2, ShippedQuantity: 4},
		},
	}, userID); err != nil {
		t.Fatalf("create tracking: %v", err)
	}

	over := models.AcceptWarehouseKirimRequest{CargoItemID: c1, ReceivedQuantity: 102, AcceptedQuantity: 102}
	if err := repo.AcceptWarehouseKirim(ctx, wh, over, userID); !errors.Is(err, ErrKirimCommentRequired) {
		t.Fatalf("over receipt without comment: got %v", err)
	}
	over.Comment = "faktda ko'p keldi"
	if err := repo.AcceptWarehouseKirim(ctx, wh, over, userID); err != nil {
		t.Fatalf("over receipt: %v", err)
	}
	if got := q(`SELECT quantity::BIGINT FROM warehouse_balance_items WHERE cargo_item_id = $1`, c1); got != 102 {
		t.Fatalf("balance = %d, want 102", got)
	}
	if err := repo.AcceptWarehouseKirim(ctx, wh, over, userID); !errors.Is(err, ErrKirimAlreadyComplete) {
		t.Fatalf("second receipt: got %v", err)
	}

	// Ortiqcha yuk1 hali kelmagan yuk2 o'rnini yopmasligi kerak.
	var status string
	if err := db.QueryRowContext(ctx, `SELECT status FROM zayavkas WHERE id = $1`, zID).Scan(&status); err != nil {
		t.Fatal(err)
	}
	if status != ZayavkaStatusChalaOmborda {
		t.Fatalf("status = %q, want %q", status, ZayavkaStatusChalaOmborda)
	}

	// Son teng bo'lsa izoh shart emas.
	exact := models.AcceptWarehouseKirimRequest{CargoItemID: c2, ReceivedQuantity: 4, AcceptedQuantity: 4}
	if err := repo.AcceptWarehouseKirim(ctx, wh, exact, userID); err != nil {
		t.Fatalf("exact receipt: %v", err)
	}
}
