package migrations

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestDropTransportMigrationRemovesFeatureArtifacts(t *testing.T) {
	path := filepath.Join("..", "..", "migrations", "050_drop_transport_milestones_epod_claims.sql")
	content, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	sql := string(content)
	for _, fragment := range []string{
		"DROP TABLE IF EXISTS transport_alerts",
		"DROP TABLE IF EXISTS claims",
		"DROP TABLE IF EXISTS delivery_proofs",
		"DROP TABLE IF EXISTS tracking_milestones",
		"DROP TABLE IF EXISTS milestone_templates",
		"'/api/claims'",
		"'/api/milestone-templates'",
	} {
		if !strings.Contains(sql, fragment) {
			t.Fatalf("migration must contain %q", fragment)
		}
	}
}
