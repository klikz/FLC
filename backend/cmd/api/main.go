package main

import (
	"context"
	"fmt"
	"path/filepath"

	"logistics-backend/internal/api"
	"logistics-backend/internal/config"
	"logistics-backend/internal/database"
	"logistics-backend/internal/logger"
	"logistics-backend/internal/migrations"
	"logistics-backend/internal/store"
)

func main() {
	cfg, err := config.Load(filepath.Join("config", "config.toml"))
	if err != nil {
		panic(fmt.Sprintf("failed to load config: %v", err))
	}

	cleanupLogger, err := logger.Init(logger.Config{
		File:  cfg.Log.File,
		Level: cfg.Log.Level,
	})
	if err != nil {
		panic(fmt.Sprintf("failed to init logger: %v", err))
	}
	defer cleanupLogger()

	logger.Info().Str("port", cfg.Server.Port).Msg("starting FLC backend")

	db, err := database.Connect(context.Background(), cfg.Database)
	if err != nil {
		logger.Fatal().Err(err).Msg("failed to connect postgres")
	}
	defer db.Close()
	logger.Info().Str("database", cfg.Database.Name).Msg("database connected")

	if err := migrations.Run(context.Background(), db, filepath.Join("migrations")); err != nil {
		logger.Fatal().Err(err).Msg("failed to run migrations")
	}
	logger.Info().Msg("migrations completed")

	dbStore := store.New(db)
	if err := dbStore.Repo().HashLegacyPasswords(context.Background()); err != nil {
		logger.Fatal().Err(err).Msg("failed to hash legacy passwords")
	}
	if err := dbStore.Repo().RecalculateAllActiveZayavkaWorkflowStatuses(context.Background()); err != nil {
		logger.Error().Err(err).Msg("failed to recalculate zayavka workflow statuses")
	} else {
		logger.Info().Msg("zayavka workflow statuses recalculated")
	}

	if err := api.StartSrv(&cfg, dbStore); err != nil {
		logger.Fatal().Err(err).Msg("server failed")
	}
}
