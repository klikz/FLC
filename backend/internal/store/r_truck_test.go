package store

import (
	"strings"
	"testing"

	"logistics-backend/internal/models"
)

func TestNormalizePlateNumber(t *testing.T) {
	if got := NormalizePlateNumber("  01 a   123 bc "); got != "01 A 123 BC" {
		t.Fatalf("NormalizePlateNumber = %q", got)
	}
}

func TestBuildTruckTripsQueryFilters(t *testing.T) {
	query, args := buildTruckTripsQuery(models.TruckTripFilter{
		DateFrom:   "2026-01-01",
		DateTo:     "2026-02-01",
		TruckID:    7,
		DriverName: "ali",
		Rated:      "no",
	})
	for _, want := range []string{
		"x.loading_date >= $1::date",
		"x.loading_date <= $2::date",
		"x.truck_id = $3",
		"x.driver_name ILIKE '%' || $4 || '%'",
		"x.rating IS NULL",
	} {
		if !strings.Contains(query, want) {
			t.Fatalf("query missing %q:\n%s", want, query)
		}
	}
	if len(args) != 4 {
		t.Fatalf("args = %v", args)
	}

	query, args = buildTruckTripsQuery(models.TruckTripFilter{Rated: "yes"})
	if !strings.Contains(query, "WHERE x.rating IS NOT NULL") || len(args) != 0 {
		t.Fatalf("rated=yes query/args wrong: %v\n%s", args, query)
	}
}
