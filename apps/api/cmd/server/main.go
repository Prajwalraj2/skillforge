// ============================================================================
// SkillForge API - Main Entry Point
// ============================================================================
//
// PURPOSE:
// This is the entry point for the SkillForge API server.
// It initializes all components and starts the HTTP server.
//
// STARTUP SEQUENCE:
// 1. Load configuration (from env vars / config file)
// 2. Initialize logger
// 3. Connect to database
// 4. Setup router with all routes and middleware
// 5. Start HTTP server
// 6. Handle graceful shutdown
//
// GRACEFUL SHUTDOWN:
// When the server receives SIGINT or SIGTERM:
// 1. Stop accepting new connections
// 2. Wait for existing requests to complete (with timeout)
// 3. Close database connections
// 4. Exit cleanly
//
// ============================================================================

package main

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"go.uber.org/zap"

	"github.com/skillforge/api/internal/config"
	"github.com/skillforge/api/internal/router"
)

// @title SkillForge API
// @version 1.0
// @description API for SkillForge - Experience Portal for Career Growth
// @host localhost:3000
// @BasePath /api/v1
// @securityDefinitions.apikey BearerAuth
// @in header
// @name Authorization
func main() {
	// ========================================================================
	// Step 1: Load Configuration
	// ========================================================================

	cfg, err := config.LoadConfig()
	if err != nil {
		fmt.Printf("Failed to load configuration: %v\n", err)
		os.Exit(1)
	}

	// ========================================================================
	// Step 2: Initialize Logger
	// ========================================================================

	var logger *zap.Logger
	if cfg.Server.IsDevelopment() {
		// Development: pretty-printed, debug level
		logger, err = zap.NewDevelopment()
	} else {
		// Production: JSON format, info level
		logger, err = zap.NewProduction()
	}
	if err != nil {
		fmt.Printf("Failed to initialize logger: %v\n", err)
		os.Exit(1)
	}
	defer logger.Sync() // Flush any buffered log entries

	logger.Info("Starting SkillForge API",
		zap.String("environment", cfg.Server.Env),
		zap.String("port", cfg.Server.Port),
	)

	// ========================================================================
	// Step 3: Connect to Database
	// ========================================================================

	db, err := config.InitDatabase(&cfg.Database, logger, cfg.Server.IsDevelopment())
	if err != nil {
		logger.Fatal("Failed to connect to database", zap.Error(err))
	}
	defer config.CloseDatabase(db, logger)

	logger.Info("Database connected successfully")

	// ========================================================================
	// Step 4: Setup Router
	// ========================================================================

	r := router.SetupRouter(db, cfg, logger)

	// ========================================================================
	// Step 5: Create HTTP Server
	// ========================================================================

	server := &http.Server{
		Addr:         ":" + cfg.Server.Port,
		Handler:      r,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// ========================================================================
	// Step 6: Start Server in Goroutine
	// ========================================================================

	go func() {
		logger.Info("Server starting",
			zap.String("address", server.Addr),
		)

		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Fatal("Failed to start server", zap.Error(err))
		}
	}()

	// ========================================================================
	// Step 7: Wait for Interrupt Signal
	// ========================================================================

	quit := make(chan os.Signal, 1)
	// SIGINT (Ctrl+C) and SIGTERM (docker stop, kubernetes)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)

	// Block until signal received
	sig := <-quit
	logger.Info("Shutdown signal received", zap.String("signal", sig.String()))

	// ========================================================================
	// Step 8: Graceful Shutdown
	// ========================================================================

	// Create a deadline for shutdown (5 seconds)
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	// Attempt graceful shutdown
	logger.Info("Shutting down server...")

	if err := server.Shutdown(ctx); err != nil {
		logger.Error("Server forced to shutdown", zap.Error(err))
	}

	logger.Info("Server stopped gracefully")
}
