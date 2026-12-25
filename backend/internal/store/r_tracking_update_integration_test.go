//go:build integration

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

func TestUpdateTracking(t *testing.T) {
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
	agentA := q(`INSERT INTO agents (name, agent_type) VALUES ('Agent A', 'tracking') RETURNING id`)
	agentB := q(`INSERT INTO agents (name, agent_type) VALUES ('Agent B', 'tracking') RETURNING id`)
	wh := q(`INSERT INTO warehouses (name, warehouse_type) VALUES ('Tashqi', 'tashqi') RETURNING id`)
	zID := q(`INSERT INTO zayavkas (general_name) VALUES ('Z1') RETURNING id`)
	c1 := q(`INSERT INTO zayavka_cargo_items (zayavka_id, name, measurement_unit_id, quantity, weight, volume_m3)
		VALUES ($1, 'yuk1', $2, 10, 1000, 10) RETURNING id`, zID, unitID)
	c2 := q(`INSERT INTO zayavka_cargo_items (zayavka_id, name, measurement_unit_id, quantity, weight, volume_m3)
		VALUES ($1, 'yuk2', $2, 4, 400, 4) RETURNING id`, zID, unitID)

	create := models.CreateTrackingRequest{
		ZayavkaID: zID, WarehouseID: wh, AgentID: agentA,
		LoadingDate: "2026-11-01", ExpectedArrivalDate: "2026-11-10",
		CarNumber: "01A001AA", AgentAmountUSD: 100, ExtraCostsUSD: 20,
		CargoItems: []models.TrackingCargoLineInput{{CargoItemID: c1, ShippedQuantity: 10, AmountUSD: 120}},
	}
	tr, err := repo.CreateTracking(ctx, create, userID)
	if err != nil {
		t.Fatalf("create: %v", err)
	}

	sumCost := func(id int64) float64 {
		var v float64
		if err := db.QueryRowContext(ctx, `SELECT total_cost_usd FROM zayavka_cargo_items WHERE id = $1`, id).Scan(&v); err != nil {
			t.Fatal(err)
		}
		return v
	}
	if got := sumCost(c1); !amountsMatch(got, 120) {
		t.Fatalf("c1 cost after create = %v", got)
	}

	// Tahrir: agent, summa, yuklar (c1 5 ta, c2 4 ta), qo'shimcha xarajat o'zgaradi.
	update := create
	update.AgentID = agentB
	update.AgentAmountUSD = 200
	update.ExtraCostsUSD = 0
	update.CarNumber = "02B002BB"
	update.CargoItems = []models.TrackingCargoLineInput{
		{CargoItemID: c1, ShippedQuantity: 5},
		{CargoItemID: c2, ShippedQuantity: 4},
	}
	got, err := repo.UpdateTracking(ctx, tr.ID, update, false, userID)
	if err != nil {
		t.Fatalf("update: %v", err)
	}
	if got.AgentID != agentB || got.CarNumber != "02B002BB" || !amountsMatch(got.AgentAmountUSD, 200) || got.ExtraCostsUSD != 0 {
		t.Fatalf("tracking fields not updated: %+v", got)
	}
	if total := sumCost(c1) + sumCost(c2); !amountsMatch(total, 200) {
		t.Fatalf("cargo costs total = %v, want 200", total)
	}
	var lines int
	var shipped float64
	if err := db.QueryRowContext(ctx, `SELECT COUNT(*), SUM(shipped_quantity) FROM tracking_cargo_items WHERE tracking_id = $1`, tr.ID).Scan(&lines, &shipped); err != nil {
		t.Fatal(err)
	}
	if lines != 2 || shipped != 9 {
		t.Fatalf("lines=%d shipped=%v", lines, shipped)
	}
	var units int
	if err := db.QueryRowContext(ctx, `SELECT COUNT(*) FROM cargo_unit_costs WHERE tracking_id = $1`, tr.ID).Scan(&units); err != nil {
		t.Fatal(err)
	}
	if units != 2 {
		t.Fatalf("unit cost rows = %d", units)
	}
	var ledAgent int64
	var ledUSD float64
	if err := db.QueryRowContext(ctx, `SELECT agent_id, amount_usd FROM agent_ledger_entries WHERE tracking_id = $1 AND entry_type = 'tracking_charge'`, tr.ID).Scan(&ledAgent, &ledUSD); err != nil {
		t.Fatal(err)
	}
	if ledAgent != agentB || !amountsMatch(ledUSD, 200) {
		t.Fatalf("agent ledger = %d %v", ledAgent, ledUSD)
	}
	var extraEntries int
	if err := db.QueryRowContext(ctx, `SELECT COUNT(*) FROM tracking_extra_cost_entries WHERE tracking_id = $1`, tr.ID).Scan(&extraEntries); err != nil {
		t.Fatal(err)
	}
	if extraEntries != 0 {
		t.Fatalf("extra entries = %d", extraEntries)
	}

	// Miqdor zayavkadagidan oshsa — xato.
	bad := update
	bad.CargoItems = []models.TrackingCargoLineInput{{CargoItemID: c1, ShippedQuantity: 11}}
	if _, err := repo.UpdateTracking(ctx, tr.ID, bad, false, userID); !errors.Is(err, ErrInvalidCargoSelection) {
		t.Fatalf("over-ship err = %v", err)
	}

	// Omborga qabul qilingandan keyin — taqiqlanadi.
	q(`INSERT INTO warehouse_grn (warehouse_id, zayavka_id, tracking_id) VALUES ($1, $2, $3) RETURNING id`, wh, zID, tr.ID)
	if _, err := repo.UpdateTracking(ctx, tr.ID, update, false, userID); !errors.Is(err, ErrTrackingEditLocked) {
		t.Fatalf("locked err = %v", err)
	}
	if locked, err := repo.TrackingEditLocked(ctx, tr.ID); err != nil || !locked {
		t.Fatalf("TrackingEditLocked = %v %v", locked, err)
	}
}
