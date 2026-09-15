package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestLoad(t *testing.T) {
	t.Parallel()

	path := filepath.Join(t.TempDir(), "config.toml")
	content := []byte(`
[server]
port = "9090"

[database]
host = "db.internal"
port = 5433
user = "flc"
password = "secret"
name = "flc_test"
sslmode = "require"

[jwt]
secret = "jwt-secret"

[log]
file = "test.log"
level = "debug"
`)
	if err := os.WriteFile(path, content, 0o600); err != nil {
		t.Fatalf("write config: %v", err)
	}

	got, err := Load(path)
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}

	if got.Server.Port != "9090" {
		t.Errorf("Server.Port = %q, want %q", got.Server.Port, "9090")
	}
	if got.Database.Host != "db.internal" || got.Database.Port != 5433 {
		t.Errorf("Database address = %s:%d, want db.internal:5433", got.Database.Host, got.Database.Port)
	}
	if got.Database.SSLMode != "require" {
		t.Errorf("Database.SSLMode = %q, want %q", got.Database.SSLMode, "require")
	}
	if got.JWT.Secret != "jwt-secret" {
		t.Errorf("JWT.Secret = %q, want %q", got.JWT.Secret, "jwt-secret")
	}
	if got.Log.File != "test.log" || got.Log.Level != "debug" {
		t.Errorf("Log = %#v, want test.log at debug", got.Log)
	}
}

func TestLoadErrors(t *testing.T) {
	t.Parallel()

	if _, err := Load(filepath.Join(t.TempDir(), "missing.toml")); err == nil {
		t.Fatal("Load() missing file error = nil")
	}

	path := filepath.Join(t.TempDir(), "invalid.toml")
	if err := os.WriteFile(path, []byte("[server\nport = 8080"), 0o600); err != nil {
		t.Fatalf("write invalid config: %v", err)
	}
	if _, err := Load(path); err == nil {
		t.Fatal("Load() malformed TOML error = nil")
	}
}
