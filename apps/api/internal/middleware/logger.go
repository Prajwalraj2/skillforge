// ============================================================================
// Request Logging Middleware
// ============================================================================
//
// PURPOSE:
// Logs all incoming HTTP requests with useful information for debugging
// and monitoring. Uses Zap for structured, high-performance logging.
//
// WHAT WE LOG:
// - HTTP method (GET, POST, etc.)
// - Request path
// - Status code
// - Response time (latency)
// - Client IP
// - User agent
// - Request ID (for tracing)
// - User ID (if authenticated)
//
// WHY STRUCTURED LOGGING (ZAP)?
// 1. JSON output - easy to parse by log aggregators (ELK, Datadog, etc.)
// 2. Very fast - minimal performance impact
// 3. Typed fields - no string formatting overhead
// 4. Level-based - can filter by severity
//
// LOG LEVELS:
// - DEBUG: Detailed debugging info (development only)
// - INFO: Normal operations (request completed)
// - WARN: Something unexpected but not an error
// - ERROR: Something failed
//
// ============================================================================

package middleware

import (
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"go.uber.org/zap"
)

// ============================================================================
// CONTEXT KEYS
// ============================================================================

const (
	// RequestIDKey is the context key for the unique request ID
	RequestIDKey = "request_id"

	// LoggerKey is the context key for the request-specific logger
	LoggerKey = "logger"
)

// ============================================================================
// LOGGER MIDDLEWARE
// ============================================================================

// LoggerMiddleware creates a logging middleware with the given Zap logger
//
// This middleware:
// 1. Generates a unique request ID for tracing
// 2. Records the start time
// 3. Calls the next handler
// 4. Logs the request details after completion
//
// Example usage:
//
//	logger, _ := zap.NewProduction()
//	router.Use(middleware.LoggerMiddleware(logger))
func LoggerMiddleware(logger *zap.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		// ====================================================================
		// Step 1: Generate unique request ID for tracing
		// ====================================================================
		// This ID helps correlate logs for a single request

		requestID := uuid.New().String()
		c.Set(RequestIDKey, requestID)

		// Add request ID to response headers for client-side debugging
		c.Header("X-Request-ID", requestID)

		// ====================================================================
		// Step 2: Create a request-specific logger with context
		// ====================================================================
		// This logger includes the request ID in all log entries

		requestLogger := logger.With(
			zap.String("request_id", requestID),
			zap.String("method", c.Request.Method),
			zap.String("path", c.Request.URL.Path),
		)
		c.Set(LoggerKey, requestLogger)

		// ====================================================================
		// Step 3: Record start time
		// ====================================================================

		startTime := time.Now()

		// ====================================================================
		// Step 4: Process the request
		// ====================================================================

		c.Next()

		// ====================================================================
		// Step 5: Calculate latency and log the request
		// ====================================================================

		latency := time.Since(startTime)
		statusCode := c.Writer.Status()

		// Build log fields
		fields := []zap.Field{
			zap.Int("status", statusCode),
			zap.Duration("latency", latency),
			zap.String("client_ip", c.ClientIP()),
			zap.String("user_agent", c.Request.UserAgent()),
			zap.Int("body_size", c.Writer.Size()),
		}

		// Add user ID if authenticated
		if userID := GetUserID(c); userID != "" {
			fields = append(fields, zap.String("user_id", userID))
		}

		// Add query parameters if present
		if c.Request.URL.RawQuery != "" {
			fields = append(fields, zap.String("query", c.Request.URL.RawQuery))
		}

		// ====================================================================
		// Step 6: Log with appropriate level based on status code
		// ====================================================================

		switch {
		case statusCode >= 500:
			// Server errors - ERROR level
			requestLogger.Error("Request completed with server error", fields...)
		case statusCode >= 400:
			// Client errors - WARN level
			requestLogger.Warn("Request completed with client error", fields...)
		case statusCode >= 300:
			// Redirects - INFO level
			requestLogger.Info("Request redirected", fields...)
		default:
			// Success - INFO level
			requestLogger.Info("Request completed", fields...)
		}
	}
}

// ============================================================================
// CONTEXT HELPERS
// ============================================================================

// GetRequestID extracts the request ID from context
func GetRequestID(c *gin.Context) string {
	if requestID, exists := c.Get(RequestIDKey); exists {
		return requestID.(string)
	}
	return ""
}

// GetLogger extracts the request-specific logger from context
//
// Example usage in handler:
//
//	logger := middleware.GetLogger(c)
//	logger.Info("Processing order", zap.String("order_id", orderID))
func GetLogger(c *gin.Context) *zap.Logger {
	if logger, exists := c.Get(LoggerKey); exists {
		return logger.(*zap.Logger)
	}
	// Return a no-op logger if not found (shouldn't happen)
	return zap.NewNop()
}
