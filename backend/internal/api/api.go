package api

import (
	"context"
	"errors"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"

	"logistics-backend/internal/config"
	"logistics-backend/internal/logger"
	"logistics-backend/internal/store"
	"logistics-backend/utils"
)

type ServerModel struct {
	Router *gin.Engine
	Store  *store.Store
	Utils  *utils.Utils
	Config *config.Config
}

func StartSrv(cfg *config.Config, dbStore *store.Store) error {
	gin.SetMode(gin.ReleaseMode)

	s := &ServerModel{
		Router: gin.New(),
		Store:  dbStore,
		Utils:  utils.NewUtils(dbStore, cfg.JWT.Secret),
		Config: cfg,
	}

	s.Router.Use(gin.Recovery())
	s.Router.Use(logger.GinMiddleware())
	s.Router.Use(requestTimeout(time.Duration(cfg.Server.RequestTimeoutSec) * time.Second))
	s.Router.Use(maxUploadSize(int64(cfg.Server.MaxUploadMB) << 20))
	s.Router.Use(cors.New(cors.Config{
		AllowOrigins:     cfg.Server.AllowedOrigins,
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization", "X-Request-ID"},
		ExposeHeaders:    []string{"X-Request-ID"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	s.Router.GET("/healthz", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})
	s.Router.GET("/readyz", func(c *gin.Context) {
		ctx, cancel := context.WithTimeout(c.Request.Context(), 2*time.Second)
		defer cancel()
		if err := s.Store.DB().PingContext(ctx); err != nil {
			c.JSON(http.StatusServiceUnavailable, gin.H{"status": "not_ready"})
			return
		}
		c.JSON(http.StatusOK, gin.H{"status": "ready"})
	})
	s.configureStatic()
	s.Routes()

	server := &http.Server{
		Addr:              ":" + cfg.Server.Port,
		Handler:           s.Router,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       time.Duration(cfg.Server.RequestTimeoutSec) * time.Second,
		WriteTimeout:      time.Duration(cfg.Server.RequestTimeoutSec+5) * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	serverErr := make(chan error, 1)
	go func() {
		logger.Info().Str("addr", server.Addr).Msg("server listening")
		serverErr <- server.ListenAndServe()
	}()

	signals := make(chan os.Signal, 1)
	signal.Notify(signals, os.Interrupt, syscall.SIGTERM)
	defer signal.Stop(signals)

	select {
	case err := <-serverErr:
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return err
	case sig := <-signals:
		logger.Info().Str("signal", sig.String()).Msg("shutting down server")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	return server.Shutdown(ctx)
}

func (s *ServerModel) abortDB(c *gin.Context, err error) {
	log := logger.FromContext(c)
	if err != nil {
		c.Set("error", err)
		log.Error().Err(err).Msg("database error")
	} else {
		log.Error().Msg("database error")
	}
	c.JSON(http.StatusInternalServerError, gin.H{"error": "database error"})
}

func (s *ServerModel) abortClient(c *gin.Context, status int, code string) {
	if code != "" {
		c.Set("error", code)
	}
	c.JSON(status, gin.H{"error": code})
}

func (s *ServerModel) currentUsername(c *gin.Context) string {
	username, _ := c.Get("username")
	value, _ := username.(string)
	return value
}

func (s *ServerModel) currentRole(c *gin.Context) string {
	role, _ := c.Get("role")
	value, _ := role.(string)
	return value
}
