package config

import (
	"errors"
	"os"
	"strconv"
	"strings"

	"github.com/pelletier/go-toml/v2"
)

type Config struct {
	Server   ServerConfig   `toml:"server"`
	Database DatabaseConfig `toml:"database"`
	JWT      JWTConfig      `toml:"jwt"`
	Log      LogConfig      `toml:"log"`
	GPS      GPSConfig      `toml:"gps"`
}

type GPSConfig struct {
	// TCPPort — GT06 (WanWay) trackerlari ulanadigan TCP port; bo'sh bo'lsa o'chiq.
	TCPPort string `toml:"tcp_port"`
	// PublicServer — trackerlarga USB orqali yoziladigan server adresi (host:port), agar
	// oldin boshqa adres kiritilmagan bo'lsa.
	PublicServer string `toml:"public_server"`
}

type ServerConfig struct {
	Port              string   `toml:"port"`
	AllowedOrigins    []string `toml:"allowed_origins"`
	RequestTimeoutSec int      `toml:"request_timeout_sec"`
	MaxUploadMB       int      `toml:"max_upload_mb"`
}

type DatabaseConfig struct {
	Host            string `toml:"host"`
	Port            int    `toml:"port"`
	User            string `toml:"user"`
	Password        string `toml:"password"`
	Name            string `toml:"name"`
	SSLMode         string `toml:"sslmode"`
	MaxOpenConns    int    `toml:"max_open_conns"`
	MaxIdleConns    int    `toml:"max_idle_conns"`
	ConnMaxLifetime int    `toml:"conn_max_lifetime_minutes"`
}

type JWTConfig struct {
	Secret string `toml:"secret"`
}

type LogConfig struct {
	File  string `toml:"file"`
	Level string `toml:"level"`
}

func Load(path string) (Config, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return Config{}, err
	}

	var cfg Config
	if err := toml.Unmarshal(raw, &cfg); err != nil {
		return Config{}, err
	}

	applyEnvironment(&cfg)
	if strings.TrimSpace(cfg.JWT.Secret) == "" {
		return Config{}, errors.New("FLC_JWT_SECRET is required")
	}
	if cfg.Server.RequestTimeoutSec <= 0 {
		cfg.Server.RequestTimeoutSec = 30
	}
	if cfg.Server.MaxUploadMB <= 0 {
		cfg.Server.MaxUploadMB = 100
	}
	if len(cfg.Server.AllowedOrigins) == 0 {
		cfg.Server.AllowedOrigins = []string{"http://localhost:5173"}
	}
	if cfg.Database.MaxOpenConns <= 0 {
		cfg.Database.MaxOpenConns = 25
	}
	if cfg.Database.MaxIdleConns <= 0 {
		cfg.Database.MaxIdleConns = 5
	}
	if cfg.Database.ConnMaxLifetime <= 0 {
		cfg.Database.ConnMaxLifetime = 30
	}

	return cfg, nil
}

func applyEnvironment(cfg *Config) {
	setString := func(key string, target *string) {
		if value, ok := os.LookupEnv(key); ok {
			*target = strings.TrimSpace(value)
		}
	}
	setInt := func(key string, target *int) {
		if value, ok := os.LookupEnv(key); ok {
			if parsed, err := strconv.Atoi(strings.TrimSpace(value)); err == nil {
				*target = parsed
			}
		}
	}

	setString("FLC_SERVER_PORT", &cfg.Server.Port)
	setString("FLC_DB_HOST", &cfg.Database.Host)
	setInt("FLC_DB_PORT", &cfg.Database.Port)
	setString("FLC_DB_USER", &cfg.Database.User)
	setString("FLC_DB_PASSWORD", &cfg.Database.Password)
	setString("FLC_DB_NAME", &cfg.Database.Name)
	setString("FLC_DB_SSLMODE", &cfg.Database.SSLMode)
	setString("FLC_JWT_SECRET", &cfg.JWT.Secret)
	setString("FLC_LOG_FILE", &cfg.Log.File)
	setString("FLC_LOG_LEVEL", &cfg.Log.Level)
	setString("FLC_GPS_TCP_PORT", &cfg.GPS.TCPPort)
	setString("FLC_GPS_PUBLIC_SERVER", &cfg.GPS.PublicServer)
	setInt("FLC_REQUEST_TIMEOUT_SEC", &cfg.Server.RequestTimeoutSec)
	setInt("FLC_MAX_UPLOAD_MB", &cfg.Server.MaxUploadMB)
	setInt("FLC_DB_MAX_OPEN_CONNS", &cfg.Database.MaxOpenConns)
	setInt("FLC_DB_MAX_IDLE_CONNS", &cfg.Database.MaxIdleConns)
	setInt("FLC_DB_CONN_MAX_LIFETIME_MINUTES", &cfg.Database.ConnMaxLifetime)

	if value, ok := os.LookupEnv("FLC_CORS_ALLOWED_ORIGINS"); ok {
		cfg.Server.AllowedOrigins = nil
		for _, origin := range strings.Split(value, ",") {
			if origin = strings.TrimSpace(origin); origin != "" {
				cfg.Server.AllowedOrigins = append(cfg.Server.AllowedOrigins, origin)
			}
		}
	}
}
