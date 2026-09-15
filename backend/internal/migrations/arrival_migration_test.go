package migrations

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestExpectedArrivalMigrationDefinesSchemaAndRoute(t *testing.T) {
	path := filepath.Join("..", "..", "migrations", "049_expected_arrival_and_alerts.sql")
	content, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	sql := string(content)
	for _, fragment := range []string{
		"ALTER TABLE trackings",
		"expected_arrival_date DATE",
		"ALTER TABLE warehouse_transfers",
		"trackings_expected_arrival_idx",
		"warehouse_transfers_overdue_idx",
		"'/api/zayavkas/alerts'",
	} {
		if !strings.Contains(sql, fragment) {
			t.Fatalf("migration must contain %q", fragment)
		}
	}
}
