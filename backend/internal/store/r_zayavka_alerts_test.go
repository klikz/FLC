package store

import (
	"errors"
	"testing"
	"time"
)

func TestParseExpectedArrivalDate(t *testing.T) {
	t.Parallel()
	loadingDate := time.Date(2026, 7, 1, 0, 0, 0, 0, time.UTC)

	parsed, err := parseExpectedArrivalDate("2026-07-05", loadingDate)
	if err != nil {
		t.Fatalf("expected valid date, got %v", err)
	}
	if !parsed.Equal(time.Date(2026, 7, 5, 0, 0, 0, 0, time.UTC)) {
		t.Fatalf("unexpected parsed date: %s", parsed)
	}

	if _, err := parseExpectedArrivalDate("", loadingDate); !errors.Is(err, ErrInvalidArrivalDate) {
		t.Fatalf("empty date must fail: %v", err)
	}
	if _, err := parseExpectedArrivalDate("2026-06-30", loadingDate); !errors.Is(err, ErrInvalidArrivalDate) {
		t.Fatalf("date before loading must fail: %v", err)
	}
}

func TestValidateAndParseArrivalDates(t *testing.T) {
	t.Parallel()
	loading, expected, err := validateAndParseArrivalDates("2026-07-01", "2026-07-03")
	if err != nil {
		t.Fatal(err)
	}
	if !loading.Equal(time.Date(2026, 7, 1, 0, 0, 0, 0, time.UTC)) {
		t.Fatalf("unexpected loading date: %s", loading)
	}
	if !expected.Equal(time.Date(2026, 7, 3, 0, 0, 0, 0, time.UTC)) {
		t.Fatalf("unexpected expected date: %s", expected)
	}

	if _, _, err := validateAndParseArrivalDates("bad-date", "2026-07-03"); err == nil {
		t.Fatal("invalid loading date must fail")
	}
	if _, _, err := validateAndParseArrivalDates("2026-07-01", "2026-06-30"); !errors.Is(err, ErrInvalidArrivalDate) {
		t.Fatalf("expected ErrInvalidArrivalDate, got %v", err)
	}
}
