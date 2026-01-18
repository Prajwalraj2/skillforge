// ============================================================================
// Database Connection & Configuration
// ============================================================================
//
// PURPOSE:
// Sets up the connection to PostgreSQL database using GORM.
// Handles connection pooling, migrations, and database configuration.
//
// GORM (Go ORM):
// - Object-Relational Mapping for Go
// - Translates Go structs to SQL tables
// - Provides type-safe database operations
// - Handles migrations automatically
//
// CONNECTION POOLING:
// Database connections are expensive to create. Connection pooling:
// 1. Maintains a pool of open connections
// 2. Reuses connections for multiple requests
// 3. Limits max connections to prevent overload
// 4. Automatically handles connection lifecycle
//
// ============================================================================

package config

import (
	"fmt"
	"time"

	"go.uber.org/zap"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"

	"github.com/skillforge/api/internal/models"
)

// ============================================================================
// DATABASE INITIALIZATION
// ============================================================================

// InitDatabase creates and configures a database connection
//
// This function:
// 1. Opens connection to PostgreSQL
// 2. Configures connection pool
// 3. Sets up GORM logging
// 4. Runs auto-migrations (in development)
//
// Parameters:
// - cfg: Database configuration (host, port, user, etc.)
// - zapLogger: Logger for database operations
// - isDev: If true, enables verbose logging and auto-migration
//
// Returns:
// - *gorm.DB: The database connection (use this for all DB operations)
// - error: Any connection or setup error
//
// Example usage:
//
//	db, err := config.InitDatabase(&cfg.Database, logger, cfg.Server.IsDevelopment())
//	if err != nil {
//	    log.Fatal("Failed to connect to database:", err)
//	}
func InitDatabase(cfg *DatabaseConfig, zapLogger *zap.Logger, isDev bool) (*gorm.DB, error) {
	// ========================================================================
	// Step 1: Configure GORM logger
	// ========================================================================
	// GORM has its own logging system for SQL queries

	var gormLogLevel logger.LogLevel
	if isDev {
		// In development, log all SQL queries (helpful for debugging)
		gormLogLevel = logger.Info
	} else {
		// In production, only log errors (performance)
		gormLogLevel = logger.Error
	}

	gormConfig := &gorm.Config{
		Logger: logger.Default.LogMode(gormLogLevel),

		// Skip default transaction for single operations (better performance)
		// You can still use explicit transactions when needed
		SkipDefaultTransaction: true,

		// Prepare statement for better performance with repeated queries
		PrepareStmt: true,
	}

	// ========================================================================
	// Step 2: Connect to PostgreSQL
	// ========================================================================
	// We support two connection modes:
	// 1. DATABASE_URL (for cloud databases like Neon, Supabase)
	// 2. Individual fields (for local Docker setup)

	dsn := cfg.GetDSN()

	// Log which mode we're using (without exposing credentials)
	if cfg.HasURL() {
		// Cloud database mode (Neon, Supabase, Railway, etc.)
		zapLogger.Info("Connecting to cloud database",
			zap.String("mode", "DATABASE_URL"),
			zap.String("connection", cfg.GetDisplayName()),
		)
	} else {
		// Local Docker mode (individual fields)
		zapLogger.Info("Connecting to local database",
			zap.String("mode", "individual fields"),
			zap.String("host", cfg.Host),
			zap.String("port", cfg.Port),
			zap.String("database", cfg.DBName),
		)
	}

	// OLD CODE (kept for reference):
	// zapLogger.Info("Connecting to database",
	//     zap.String("host", cfg.Host),
	//     zap.String("database", cfg.DBName),
	// )

	db, err := gorm.Open(postgres.Open(dsn), gormConfig)
	if err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	// ========================================================================
	// Step 3: Configure connection pool
	// ========================================================================
	// Get the underlying *sql.DB to configure pooling

	sqlDB, err := db.DB()
	if err != nil {
		return nil, fmt.Errorf("failed to get underlying sql.DB: %w", err)
	}

	// Maximum number of open connections
	// Too few = requests wait for connections
	// Too many = overwhelms the database
	sqlDB.SetMaxOpenConns(25)

	// Maximum number of idle connections in the pool
	// These are kept open for quick reuse
	sqlDB.SetMaxIdleConns(10)

	// Maximum time a connection can be reused
	// Prevents stale connections
	sqlDB.SetConnMaxLifetime(5 * time.Minute)

	// Maximum time a connection can be idle before being closed
	sqlDB.SetConnMaxIdleTime(1 * time.Minute)

	// ========================================================================
	// Step 4: Test the connection
	// ========================================================================

	if err := sqlDB.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping database: %w", err)
	}

	zapLogger.Info("Database connection established successfully")

	// ========================================================================
	// Step 5: Run auto-migrations (development only)
	// ========================================================================
	// AutoMigrate creates/updates tables based on your models

	if isDev {
		zapLogger.Info("Running auto-migrations...")
		if err := runMigrations(db); err != nil {
			return nil, fmt.Errorf("failed to run migrations: %w", err)
		}
		zapLogger.Info("Migrations completed successfully")
	}

	return db, nil
}

// ============================================================================
// MIGRATIONS
// ============================================================================

// runMigrations runs GORM auto-migrations for all models
//
// AutoMigrate will:
// - Create tables if they don't exist
// - Add missing columns
// - Add missing indexes
//
// AutoMigrate will NOT:
// - Delete columns (to prevent data loss)
// - Change column types
// - Delete tables
//
// For production, use proper migration files instead!
func runMigrations(db *gorm.DB) error {
	// List all models to migrate
	// Add new models here as you create them
	return db.AutoMigrate(
		&models.User{},
		&models.Profile{},
		&models.ProviderProfile{},
		&models.Project{},
		&models.Application{},
		&models.Review{},
	)
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

// CloseDatabase gracefully closes the database connection
//
// # Call this when shutting down the server
//
// Example usage:
//
//	defer config.CloseDatabase(db, logger)
func CloseDatabase(db *gorm.DB, logger *zap.Logger) {
	sqlDB, err := db.DB()
	if err != nil {
		logger.Error("Error getting underlying db connection", zap.Error(err))
		return
	}

	if err := sqlDB.Close(); err != nil {
		logger.Error("Error closing database connection", zap.Error(err))
		return
	}

	logger.Info("Database connection closed")
}

// HealthCheck checks if the database connection is healthy
//
// Useful for health check endpoints
func HealthCheck(db *gorm.DB) error {
	sqlDB, err := db.DB()
	if err != nil {
		return err
	}
	return sqlDB.Ping()
}
