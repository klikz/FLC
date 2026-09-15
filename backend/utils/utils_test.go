package utils

import (
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"

	"logistics-backend/internal/models"
)

func TestIssueAndParseToken(t *testing.T) {
	t.Parallel()

	u := NewUtils(nil, "test-secret")
	token, err := u.IssueToken(models.User{
		ID:       42,
		Username: "operator",
		Role:     "admin",
	})
	if err != nil {
		t.Fatalf("IssueToken() error = %v", err)
	}

	got, err := u.ParseToken(token)
	if err != nil {
		t.Fatalf("ParseToken() error = %v", err)
	}

	want := models.ParsedToken{UserID: 42, Username: "operator", Role: "admin"}
	if got != want {
		t.Fatalf("ParseToken() = %#v, want %#v", got, want)
	}
}

func TestParseTokenRejectsInvalidTokens(t *testing.T) {
	t.Parallel()

	validToken, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"sub":     "operator",
		"user_id": 42,
		"role":    "user",
	}).SignedString([]byte("different-secret"))
	if err != nil {
		t.Fatalf("sign test token: %v", err)
	}

	u := NewUtils(nil, "test-secret")
	for _, token := range []string{"", "not-a-jwt", validToken} {
		if _, err := u.ParseToken(token); err == nil {
			t.Errorf("ParseToken(%q) unexpectedly succeeded", token)
		}
	}
}

func TestParseTokenIgnoresNonStringIdentityClaims(t *testing.T) {
	t.Parallel()

	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"sub":     123,
		"user_id": 7,
		"role":    true,
		"exp":     time.Now().Add(time.Hour).Unix(),
	}).SignedString([]byte("test-secret"))
	if err != nil {
		t.Fatalf("sign test token: %v", err)
	}

	got, err := NewUtils(nil, "test-secret").ParseToken(token)
	if err != nil {
		t.Fatalf("ParseToken() error = %v", err)
	}
	if got.Username != "" || got.Role != "" || got.UserID != 7 {
		t.Fatalf("ParseToken() = %#v, want empty identity strings and user ID 7", got)
	}
}
