// ============================================================================
// Package config - Application Configuration Management
// ============================================================================
//
// PURPOSE:
// This package handles all configuration loading for the API server.
// It reads configuration from environment variables and/or config files,
// providing a single source of truth for all settings.
//
// WHY IS THIS NECESSARY?
// 1. Separates configuration from code (12-factor app principle)
// 2. Allows different settings for dev/staging/production
// 3. Keeps secrets out of source code
// 4. Makes deployment configuration easy
//
// HOW IT WORKS:
// - Uses Viper library for flexible config management
// - Supports environment variables (for production/Docker)
// - Supports config files (for local development)
// - Environment variables override config file values
//
// ============================================================================

package config

import (
	"fmt"
	"os"
	"time"

	"github.com/joho/godotenv" // Loads .env file (like Node.js's dotenv package)
	"github.com/spf13/viper"
)

// Config holds all configuration for the application.
// This struct is the central place for all settings.
// Each field maps to an environment variable or config file key.
type Config struct {
	Server   ServerConfig   // Server-related settings (port, environment)
	Database DatabaseConfig // Database connection settings
	JWT      JWTConfig      // Authentication token settings
	Redis    RedisConfig    // Cache/session settings
	CORS     CORSConfig     // Cross-Origin Resource Sharing settings
}

// ServerConfig contains HTTP server settings
type ServerConfig struct {
	Port string // Port to listen on (e.g., "8080")
	Env  string // Environment: "development", "staging", "production"
}

// DatabaseConfig contains PostgreSQL connection settings
//
// SUPPORTS TWO MODES:
// 1. URL Mode (Recommended for cloud databases like Neon, Supabase):
//   - Set DATABASE_URL environment variable
//   - Example: postgresql://user:pass@host/dbname?sslmode=require
//
// 2. Individual Fields Mode (For local development with Docker):
//   - Set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSLMODE
//   - Example: DB_HOST=localhost DB_PORT=5433 ...
//
// If DATABASE_URL is set, it takes priority over individual fields.
type DatabaseConfig struct {
	// URL is the full database connection string (used by cloud providers like Neon)
	// Example: postgresql://user:password@host:5432/dbname?sslmode=require
	// If this is set, the individual fields below are ignored
	URL string

	// =========================================================================
	// Individual fields (used when URL is not set - e.g., local Docker setup)
	// =========================================================================
	Host     string // Database server hostname
	Port     string // Database server port
	User     string // Database username
	Password string // Database password
	DBName   string // Database name
	SSLMode  string // SSL mode: "disable", "require", "verify-full"
}

// JWTConfig contains JWT authentication settings
type JWTConfig struct {
	Secret        string        // Secret key for signing tokens
	AccessExpiry  time.Duration // How long access tokens are valid
	RefreshExpiry time.Duration // How long refresh tokens are valid
}

// RedisConfig contains Redis connection settings
type RedisConfig struct {
	URL      string // Redis server URL (host:port)
	Password string // Redis password (empty if none)
}

// CORSConfig contains Cross-Origin Resource Sharing settings
type CORSConfig struct {
	AllowedOrigins []string // List of allowed frontend URLs
}

// LoadConfig reads configuration from environment variables and config files.
//
// Priority order (highest to lowest):
// 1. Environment variables (e.g., DB_HOST)
// 2. Config file (config.yaml)
// 3. Default values set in this function
//
// Returns:
// - *Config: The loaded configuration
// - error: Any error that occurred during loading
func LoadConfig() (*Config, error) {
	// ========================================================================
	// Load .env file (if exists)
	// ========================================================================
	// This is similar to Node.js's `require('dotenv').config()`
	// godotenv loads environment variables from .env file into os.Environ()
	// Then Viper can read them via AutomaticEnv()
	//
	// Note: In production, you typically set env vars directly (not via .env)
	// The .env file is mainly for local development convenience

	// Try to load .env from current directory (apps/api/)
	if err := godotenv.Load(); err != nil {
		// .env file not found is OK - we might be in production with real env vars
		// Only log if the file exists but couldn't be read
		if _, statErr := os.Stat(".env"); statErr == nil {
			// File exists but couldn't be loaded - this is an error
			return nil, fmt.Errorf("error loading .env file: %w", err)
		}
		// File doesn't exist - that's fine, continue without it
	}

	// Initialize Viper
	v := viper.New()

	// ========================================================================
	// Set default values
	// ========================================================================
	// These are used if no environment variable or config file value is found

	// Server defaults
	v.SetDefault("server.port", "3002")
	v.SetDefault("server.env", "development")

	// =========================================================================
	// Database defaults
	// =========================================================================
	// We support TWO modes:
	// 1. DATABASE_URL (cloud databases like Neon, Supabase, Railway)
	// 2. Individual fields (local Docker setup)

	// No default for URL - if not set, we'll use individual fields
	v.SetDefault("database.url", "")

	// Individual field defaults (for local development with Docker)
	// These are IGNORED if DATABASE_URL is set
	v.SetDefault("database.host", "localhost")
	v.SetDefault("database.port", "5433") // Using 5433 since 5432 is often in use locally
	v.SetDefault("database.user", "postgres")
	v.SetDefault("database.password", "postgres")
	v.SetDefault("database.name", "skillforge")
	v.SetDefault("database.sslmode", "disable")

	// JWT defaults
	v.SetDefault("jwt.secret", "change-this-secret-in-production")
	v.SetDefault("jwt.access_expiry", "15m")
	v.SetDefault("jwt.refresh_expiry", "168h") // 7 days

	// Redis defaults
	v.SetDefault("redis.url", "localhost:6379")
	v.SetDefault("redis.password", "")

	// CORS defaults
	v.SetDefault("cors.allowed_origins", []string{"http://localhost:5173", "http://localhost:3000"})

	// ========================================================================
	// Configure environment variable reading
	// ========================================================================
	// This allows settings like DB_HOST to override database.host

	v.AutomaticEnv() // Automatically read environment variables

	// Map environment variable names to config keys
	// Example: PORT env var maps to server.port config key
	v.BindEnv("server.port", "PORT")
	v.BindEnv("server.env", "ENV")

	// =========================================================================
	// Database environment variables
	// =========================================================================
	// DATABASE_URL is the preferred way for cloud databases (Neon, Supabase, etc.)
	// If DATABASE_URL is set, individual DB_* variables are ignored
	v.BindEnv("database.url", "DATABASE_URL")

	// Individual DB fields (used when DATABASE_URL is not set)
	// Keeping these for backward compatibility with Docker local setup
	v.BindEnv("database.host", "DB_HOST")
	v.BindEnv("database.port", "DB_PORT")
	v.BindEnv("database.user", "DB_USER")
	v.BindEnv("database.password", "DB_PASSWORD")
	v.BindEnv("database.name", "DB_NAME")
	v.BindEnv("database.sslmode", "DB_SSLMODE")

	v.BindEnv("jwt.secret", "JWT_SECRET")
	v.BindEnv("jwt.access_expiry", "JWT_ACCESS_EXPIRY")
	v.BindEnv("jwt.refresh_expiry", "JWT_REFRESH_EXPIRY")
	v.BindEnv("redis.url", "REDIS_URL")
	v.BindEnv("redis.password", "REDIS_PASSWORD")

	// ========================================================================
	// Try to read config file (optional)
	// ========================================================================
	// Config file is optional - environment variables can be used instead

	v.SetConfigName("config")     // Look for config.yaml or config.json
	v.SetConfigType("yaml")       // Prefer YAML format
	v.AddConfigPath(".")          // Look in current directory
	v.AddConfigPath("./apps/api") // Also look in api directory

	// Read config file if it exists (ignore error if not found)
	if err := v.ReadInConfig(); err != nil {
		// Config file not found is OK - we'll use env vars and defaults
		if _, ok := err.(viper.ConfigFileNotFoundError); !ok {
			// Some other error occurred
			return nil, fmt.Errorf("error reading config file: %w", err)
		}
	}

	// ========================================================================
	// Parse duration strings
	// ========================================================================
	// Convert string durations like "15m" to time.Duration

	accessExpiry, err := time.ParseDuration(v.GetString("jwt.access_expiry"))
	if err != nil {
		accessExpiry = 15 * time.Minute // Default to 15 minutes if parsing fails
	}

	refreshExpiry, err := time.ParseDuration(v.GetString("jwt.refresh_expiry"))
	if err != nil {
		refreshExpiry = 7 * 24 * time.Hour // Default to 7 days if parsing fails
	}

	// ========================================================================
	// Build and return the Config struct
	// ========================================================================

	config := &Config{
		Server: ServerConfig{
			Port: v.GetString("server.port"),
			Env:  v.GetString("server.env"),
		},
		Database: DatabaseConfig{
			// URL mode (for cloud databases like Neon)
			URL: v.GetString("database.url"),

			// Individual fields mode (for local Docker setup)
			// These are used only if URL is empty
			Host:     v.GetString("database.host"),
			Port:     v.GetString("database.port"),
			User:     v.GetString("database.user"),
			Password: v.GetString("database.password"),
			DBName:   v.GetString("database.name"),
			SSLMode:  v.GetString("database.sslmode"),
		},
		JWT: JWTConfig{
			Secret:        v.GetString("jwt.secret"),
			AccessExpiry:  accessExpiry,
			RefreshExpiry: refreshExpiry,
		},
		Redis: RedisConfig{
			URL:      v.GetString("redis.url"),
			Password: v.GetString("redis.password"),
		},
		CORS: CORSConfig{
			AllowedOrigins: v.GetStringSlice("cors.allowed_origins"),
		},
	}

	return config, nil
}

// GetDSN returns the PostgreSQL Data Source Name (connection string).
// This is the format required by GORM to connect to the database.
//
// SUPPORTS TWO MODES:
// 1. If URL is set (cloud database like Neon):
//   - Returns the URL directly
//   - Example: "postgresql://user:pass@host/dbname?sslmode=require"
//
// 2. If URL is empty (local Docker setup):
//   - Builds DSN from individual fields
//   - Example: "host=localhost user=postgres password=postgres dbname=skillforge port=5433 sslmode=disable"
func (c *DatabaseConfig) GetDSN() string {
	// =========================================================================
	// Mode 1: Use DATABASE_URL if provided (cloud databases like Neon)
	// =========================================================================
	// Cloud providers like Neon, Supabase, Railway provide a full connection URL
	// This is the preferred method for production/cloud deployments
	if c.URL != "" {
		return c.URL
	}

	// =========================================================================
	// Mode 2: Build DSN from individual fields (local Docker setup)
	// =========================================================================
	// This is used when running PostgreSQL locally via Docker
	// The old way - kept for backward compatibility and local development

	// OLD CODE (kept for reference):
	// return fmt.Sprintf(
	//     "host=%s user=%s password=%s dbname=%s port=%s sslmode=%s",
	//     c.Host, c.User, c.Password, c.DBName, c.Port, c.SSLMode,
	// )

	return fmt.Sprintf(
		"host=%s user=%s password=%s dbname=%s port=%s sslmode=%s",
		c.Host,
		c.User,
		c.Password,
		c.DBName,
		c.Port,
		c.SSLMode,
	)
}

// HasURL returns true if a DATABASE_URL is configured
// Useful for logging which mode is being used
func (c *DatabaseConfig) HasURL() bool {
	return c.URL != ""
}

// GetDisplayName returns a safe string for logging (hides password)
func (c *DatabaseConfig) GetDisplayName() string {
	if c.URL != "" {
		// For URL mode, just show that we're using URL (don't expose credentials)
		return "DATABASE_URL (cloud)"
	}
	// For individual fields mode, show host and database name
	return fmt.Sprintf("%s:%s/%s", c.Host, c.Port, c.DBName)
}

// IsDevelopment returns true if running in development mode.
// Useful for enabling debug features, verbose logging, etc.
func (c *ServerConfig) IsDevelopment() bool {
	return c.Env == "development"
}

// IsProduction returns true if running in production mode.
// Useful for enabling production optimizations, security features, etc.
func (c *ServerConfig) IsProduction() bool {
	return c.Env == "production"
}
