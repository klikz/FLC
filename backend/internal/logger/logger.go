package logger

import (
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/rs/zerolog"
)

type Config struct {
	File  string
	Level string
}

const RequestIDKey = "request_id"

var log zerolog.Logger

func Init(cfg Config) (func(), error) {
	if cfg.File == "" {
		cfg.File = "logger.log"
	}

	if err := os.MkdirAll("logs", 0o755); err != nil {
		return nil, err
	}

	logPath := cfg.File
	if !strings.Contains(logPath, string(os.PathSeparator)) {
		logPath = "logs/" + logPath
	}

	file, err := os.OpenFile(logPath, os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o666)
	if err != nil {
		return nil, err
	}

	level := zerolog.InfoLevel
	switch strings.ToLower(strings.TrimSpace(cfg.Level)) {
	case "debug":
		level = zerolog.DebugLevel
	case "warn", "warning":
		level = zerolog.WarnLevel
	case "error":
		level = zerolog.ErrorLevel
	}
	zerolog.SetGlobalLevel(level)
	zerolog.TimeFieldFormat = time.RFC3339

	consoleWriter := zerolog.ConsoleWriter{
		Out:        os.Stdout,
		TimeFormat: "2006-01-02 15:04:05",
	}
	// File: JSON lines for searchability; console: human-readable.
	multi := zerolog.MultiLevelWriter(consoleWriter, file)

	log = zerolog.New(multi).
		With().
		Timestamp().
		Caller().
		Logger()

	cleanup := func() {
		Info().Msg("logger stopped")
		_ = file.Close()
	}

	Info().
		Str("file", logPath).
		Str("level", level.String()).
		Msg("logger started")

	return cleanup, nil
}

func L() *zerolog.Logger {
	return &log
}

func Info() *zerolog.Event {
	return log.Info()
}

func Warn() *zerolog.Event {
	return log.Warn()
}

func Error() *zerolog.Event {
	return log.Error()
}

func Fatal() *zerolog.Event {
	return log.Fatal()
}

func Debug() *zerolog.Event {
	return log.Debug()
}

func FromContext(c *gin.Context) zerolog.Logger {
	if c == nil {
		return log
	}
	ctxLog := log
	if requestID, ok := c.Get(RequestIDKey); ok {
		if value, ok := requestID.(string); ok && value != "" {
			ctxLog = ctxLog.With().Str("request_id", value).Logger()
		}
	}
	if username, ok := c.Get("username"); ok {
		if value, ok := username.(string); ok && value != "" {
			ctxLog = ctxLog.With().Str("user", value).Logger()
		}
	}
	if c.Request != nil {
		ctxLog = ctxLog.With().
			Str("method", c.Request.Method).
			Str("path", c.Request.URL.Path).
			Logger()
	}
	return ctxLog
}

func GinMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		path := c.Request.URL.Path
		query := c.Request.URL.RawQuery

		requestID := c.GetHeader("X-Request-ID")
		if requestID == "" {
			requestID = uuid.NewString()
		}
		c.Set(RequestIDKey, requestID)
		c.Writer.Header().Set("X-Request-ID", requestID)

		c.Next()

		status := c.Writer.Status()
		var event *zerolog.Event
		switch {
		case status >= 500:
			event = Error()
		case status >= 400:
			event = Warn()
		default:
			event = Info()
		}

		event = event.
			Str("request_id", requestID).
			Str("method", c.Request.Method).
			Str("path", path).
			Int("status", status).
			Dur("latency", time.Since(start)).
			Str("ip", c.ClientIP())

		if query != "" {
			event = event.Str("query", query)
		}
		if username, ok := c.Get("username"); ok {
			if value, ok := username.(string); ok {
				event = event.Str("user", value)
			}
		}
		if len(c.Errors) > 0 {
			event = event.Str("gin_error", c.Errors.String())
		}
		if errValue, ok := c.Get("error"); ok {
			if err, ok := errValue.(error); ok && err != nil {
				event = event.Err(err)
			} else if text, ok := errValue.(string); ok && text != "" {
				event = event.Str("error", text)
			}
		}

		if status >= 500 {
			event.Msg("request failed")
			return
		}
		if status >= 400 {
			event.Msg("request warning")
			return
		}
		event.Msg("request")
	}
}