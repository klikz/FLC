package api

import (
	"testing"

	"logistics-backend/internal/config"
)

func TestSafeUploadPath(t *testing.T) {
	t.Parallel()

	valid := []string{
		"zayavkas/1/photo/file.jpg",
		"/trackings/2/document.pdf",
		`transfers\3\driver.png`,
	}
	for _, input := range valid {
		if _, ok := safeUploadPath(input); !ok {
			t.Fatalf("expected %q to be accepted", input)
		}
	}

	invalid := []string{"", ".", "../secret.txt", "a/../../secret.txt", `C:\secret.txt`}
	for _, input := range invalid {
		if _, ok := safeUploadPath(input); ok {
			t.Fatalf("expected %q to be rejected", input)
		}
	}
}

func TestUploadSignatureDependsOnPathAndExpiry(t *testing.T) {
	t.Parallel()

	server := &ServerModel{Config: &config.Config{JWT: config.JWTConfig{Secret: "test-secret"}}}
	first := server.uploadSignature("zayavkas/1/file.jpg", 100)
	if first == server.uploadSignature("zayavkas/2/file.jpg", 100) {
		t.Fatal("signature must depend on path")
	}
	if first == server.uploadSignature("zayavkas/1/file.jpg", 101) {
		t.Fatal("signature must depend on expiry")
	}
	if first != server.uploadSignature("zayavkas/1/file.jpg", 100) {
		t.Fatal("signature must be deterministic")
	}
}
