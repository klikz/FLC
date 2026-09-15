//go:build integration

package migrations

import (
	"context"
	"database/sql"
	"os"
	"path/filepath"
	"testing"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"
)

func TestFreshDatabaseMigrations(t *testing.T) {
	dsn := os.Getenv("FLC_TEST_DATABASE_DSN")
	if dsn == "" {
		t.Skip("FLC_TEST_DATABASE_DSN is not set")
	}

	db, err := sql.Open("pgx", dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()

	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer cancel()

	if _, err := db.ExecContext(ctx, `DROP SCHEMA public CASCADE; CREATE SCHEMA public`); err != nil {
		t.Fatalf("reset schema: %v", err)
	}
	if err := Run(ctx, db, filepath.Join("..", "..", "migrations")); err != nil {
		t.Fatalf("run migrations: %v", err)
	}

	var applied bool
	if err := db.QueryRowContext(
		ctx,
		`SELECT EXISTS (
			SELECT 1 FROM schema_migrations
			WHERE version = '046_inventory_integrity_and_query_indexes.sql'
		)`,
	).Scan(&applied); err != nil {
		t.Fatal(err)
	}
	if !applied {
		t.Fatal("latest inventory integrity migration was not applied")
	}

	var trackingUniqueExists bool
	if err := db.QueryRowContext(
		ctx,
		`SELECT EXISTS (
			SELECT 1
			FROM pg_constraint
			WHERE conname = 'tracking_cargo_items_cargo_item_id_key'
		)`,
	).Scan(&trackingUniqueExists); err != nil {
		t.Fatal(err)
	}
	if trackingUniqueExists {
		t.Fatal("cargo item uniqueness still prevents partial multi-tracking")
	}
}
