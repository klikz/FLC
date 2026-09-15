package main

import (
	"context"
	"flag"
	"fmt"
	"path/filepath"
	"time"

	"logistics-backend/internal/config"
	"logistics-backend/internal/database"
	"logistics-backend/internal/routecomments"
)

func main() {
	dryRun := flag.Bool("dry-run", false, "show updates without changing database")
	timeout := flag.Duration("timeout", 30*time.Second, "database operation timeout")
	flag.Parse()

	cfg, err := config.Load(filepath.Join("config", "config.toml"))
	if err != nil {
		panic(fmt.Sprintf("failed to load config: %v", err))
	}

	ctx, cancel := context.WithTimeout(context.Background(), *timeout)
	defer cancel()

	db, err := database.Connect(ctx, cfg.Database)
	if err != nil {
		panic(err)
	}
	defer db.Close()

	count, err := routecomments.Apply(ctx, db, *dryRun)
	if err != nil {
		panic(err)
	}

	if *dryRun {
		fmt.Printf("DRY-RUN completed. %d route comments prepared.\n", count)
		return
	}
	fmt.Printf("Updated routes comments: %d\n", count)
}
