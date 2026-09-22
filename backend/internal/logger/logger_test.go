package logger

import (
	"net/http"
	"testing"
)

func TestIsReadOnlyMethod(t *testing.T) {
	t.Parallel()
	for _, method := range []string{http.MethodGet, http.MethodHead, http.MethodOptions} {
		if !isReadOnlyMethod(method) {
			t.Fatalf("%s should be read-only", method)
		}
	}
	for _, method := range []string{http.MethodPost, http.MethodPut, http.MethodPatch, http.MethodDelete} {
		if isReadOnlyMethod(method) {
			t.Fatalf("%s should be a mutation", method)
		}
	}
}

func TestExtractResponseError(t *testing.T) {
	t.Parallel()
	if got := extractResponseError([]byte(`{"error":"invalid cash movement"}`)); got != "invalid cash movement" {
		t.Fatalf("got %q", got)
	}
	if got := extractResponseError([]byte(`{"ok":true}`)); got != "" {
		t.Fatalf("empty expected, got %q", got)
	}
	if got := extractResponseError(nil); got != "" {
		t.Fatalf("nil body: %q", got)
	}
}
