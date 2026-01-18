// ============================================================================
// Panic Recovery Middleware
// ============================================================================
//
// PURPOSE:
// Catches panics (unexpected crashes) in handlers and returns a proper
// error response instead of crashing the entire server.
//
// WHY IS THIS IMPORTANT?
// 1. Without recovery, one bad request could crash the whole server
// 2. Users get a proper error message instead of connection closed
// 3. We can log the panic for debugging
// 4. Server keeps running for other users
//
// WHAT CAUSES PANICS?
// - Nil pointer dereference
// - Index out of bounds
// - Type assertion failures
// - Explicit panic() calls
//
// BEST PRACTICE:
// While this catches panics, you should still handle errors properly
// in your code. This is a last-resort safety net.
//
// ============================================================================

package middleware

import (
	"net/http"
	"runtime/debug"

	"github.com/gin-gonic/gin"
	"github.com/skillforge/api/pkg/response"
	"go.uber.org/zap"
)

// ============================================================================
// RECOVERY MIDDLEWARE
// ============================================================================

// RecoveryMiddleware creates a middleware that recovers from panics
//
// When a panic occurs:
// 1. Catches the panic
// 2. Logs the error with stack trace
// 3. Returns a 500 Internal Server Error to the client
// 4. Prevents the panic from crashing the server
//
// Example usage:
//
//	logger, _ := zap.NewProduction()
//	router.Use(middleware.RecoveryMiddleware(logger))
func RecoveryMiddleware(logger *zap.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			// recover() catches any panic that occurred
			if err := recover(); err != nil {
				// ============================================================
				// Step 1: Get the stack trace
				// ============================================================
				// This shows exactly where the panic occurred

				stackTrace := string(debug.Stack())

				// ============================================================
				// Step 2: Log the panic with full details
				// ============================================================

				// Get request-specific logger if available
				requestLogger := logger
				if l, exists := c.Get(LoggerKey); exists {
					requestLogger = l.(*zap.Logger)
				}

				requestLogger.Error("Panic recovered",
					zap.Any("error", err),
					zap.String("stack", stackTrace),
					zap.String("path", c.Request.URL.Path),
					zap.String("method", c.Request.Method),
				)

				// ============================================================
				// Step 3: Return error response to client
				// ============================================================
				// Don't expose internal details to users!

				c.AbortWithStatusJSON(http.StatusInternalServerError, response.Response{
					Success: false,
					Message: "An unexpected error occurred. Please try again later.",
					Error: &response.ErrorInfo{
						Code: "INTERNAL_ERROR",
						// Don't include stack trace in response - security risk!
					},
				})
			}
		}()

		// Process the request (might panic)
		c.Next()
	}
}

// ============================================================================
// CUSTOM RECOVERY WITH OPTIONS
// ============================================================================

// RecoveryConfig holds configuration for the recovery middleware
type RecoveryConfig struct {
	// Logger for logging panics
	Logger *zap.Logger

	// IncludeStackInResponse - if true, includes stack trace in error response
	// WARNING: Only enable in development! Security risk in production.
	IncludeStackInResponse bool

	// CustomRecoveryFunc is called when a panic is recovered
	// Use this for custom handling (e.g., alerting, metrics)
	CustomRecoveryFunc func(c *gin.Context, err interface{})
}

// RecoveryWithConfig creates a recovery middleware with custom configuration
//
// Example usage:
//
//	router.Use(middleware.RecoveryWithConfig(middleware.RecoveryConfig{
//	    Logger: logger,
//	    IncludeStackInResponse: config.Server.IsDevelopment(),
//	    CustomRecoveryFunc: func(c *gin.Context, err interface{}) {
//	        // Send alert to monitoring service
//	        alertService.SendPanicAlert(err)
//	    },
//	}))
func RecoveryWithConfig(config RecoveryConfig) gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if err := recover(); err != nil {
				stackTrace := string(debug.Stack())

				// Log the panic
				config.Logger.Error("Panic recovered",
					zap.Any("error", err),
					zap.String("stack", stackTrace),
				)

				// Call custom recovery function if provided
				if config.CustomRecoveryFunc != nil {
					config.CustomRecoveryFunc(c, err)
				}

				// Build response
				errorResponse := response.Response{
					Success: false,
					Message: "An unexpected error occurred",
					Error: &response.ErrorInfo{
						Code: "INTERNAL_ERROR",
					},
				}

				// Include stack trace in development
				if config.IncludeStackInResponse {
					errorResponse.Error.Details = map[string]interface{}{
						"error": err,
						"stack": stackTrace,
					}
				}

				c.AbortWithStatusJSON(http.StatusInternalServerError, errorResponse)
			}
		}()

		c.Next()
	}
}
