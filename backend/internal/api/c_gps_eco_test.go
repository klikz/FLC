package api

import "testing"

func TestGpsEcoCommand(t *testing.T) {
	if cmd, ok := gpsEcoCommand(10); !ok || cmd != "SWMODE,1,10#" {
		t.Fatalf("got %q %v", cmd, ok)
	}
	for _, bad := range []int{0, -1, 721} {
		if _, ok := gpsEcoCommand(bad); ok {
			t.Errorf("minutes %d should be rejected", bad)
		}
	}
	if !validGpsCommand("SWMODE,1,720#") {
		t.Fatal("eco command must pass generic validation")
	}
}
