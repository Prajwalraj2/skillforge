// ============================================================================
// Authentication Middleware
// ============================================================================
//
// PURPOSE:
// This middleware intercepts requests to protected routes and validates
// the JWT token before allowing access to the handler.
//
// HOW IT WORKS:
// 1. Extract token from Authorization header (Bearer token)
// 2. Validate the token (signature, expiration)
// 3. Extract user claims (ID, role, etc.)
// 4. Store claims in request context for handlers to use
// 5. If invalid, return 401 Unauthorized
//
// USAGE IN ROUTES:
//
//	// Public route - no auth needed
//	router.GET("/projects", projectHandler.List)
//
//	// Protected route - requires valid token
//	protected := router.Group("/")
//	protected.Use(middleware.AuthMiddleware(jwtManager))
//	protected.POST("/projects", projectHandler.Create)
//
// ============================================================================

package middleware

import (
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/skillforge/api/pkg/auth"
	"github.com/skillforge/api/pkg/response"
)

// ============================================================================
// CONTEXT KEYS
// ============================================================================
// These keys are used to store/retrieve data from the request context

const (
	// UserIDKey is the context key for the authenticated user's ID
	UserIDKey = "user_id"

	// UserEmailKey is the context key for the authenticated user's email
	UserEmailKey = "user_email"

	// UserRoleKey is the context key for the authenticated user's role
	UserRoleKey = "user_role"

	// ClaimsKey is the context key for the full JWT claims
	ClaimsKey = "claims"
)

// ============================================================================
// AUTH MIDDLEWARE
// ============================================================================

// AuthMiddleware creates a middleware that validates JWT tokens
//
// This middleware:
// 1. Checks for Authorization header with Bearer token
// 2. Validates the token using JWTManager
// 3. Stores user info in context for downstream handlers
// 4. Returns 401 if token is missing or invalid
//
// Example usage:
//
//	jwtManager := auth.NewJWTManager(secret, accessExp, refreshExp)
//	protected := router.Group("/api")
//	protected.Use(middleware.AuthMiddleware(jwtManager))
func AuthMiddleware(jwtManager *auth.JWTManager) gin.HandlerFunc {
	return func(c *gin.Context) {
		// ====================================================================
		// Step 1: Get the Authorization header
		// ====================================================================
		// Expected format: "Bearer <token>"

		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			response.Unauthorized(c, "Authorization header is required")
			c.Abort() // Stop processing, don't call next handler
			return
		}

		// ====================================================================
		// Step 2: Extract the token from "Bearer <token>"
		// ====================================================================

		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || strings.ToLower(parts[0]) != "bearer" {
			response.Unauthorized(c, "Authorization header format must be 'Bearer <token>'")
			c.Abort()
			return
		}

		tokenString := parts[1]

		// ====================================================================
		// Step 3: Validate the token
		// ====================================================================

		claims, err := jwtManager.ValidateAccessToken(tokenString)
		if err != nil {
			// Provide specific error messages for better debugging
			switch err {
			case auth.ErrExpiredToken:
				response.Unauthorized(c, "Token has expired")
			case auth.ErrInvalidToken:
				response.Unauthorized(c, "Invalid token")
			case auth.ErrInvalidClaims:
				response.Unauthorized(c, "Invalid token claims")
			default:
				response.Unauthorized(c, "Authentication failed")
			}
			c.Abort()
			return
		}

		// ====================================================================
		// Step 4: Store user info in context
		// ====================================================================
		// This makes user info available to all downstream handlers

		c.Set(UserIDKey, claims.UserID)
		c.Set(UserEmailKey, claims.Email)
		c.Set(UserRoleKey, claims.Role)
		c.Set(ClaimsKey, claims)

		// ====================================================================
		// Step 5: Continue to the next handler
		// ====================================================================

		c.Next()
	}
}

// ============================================================================
// ROLE-BASED AUTHORIZATION
// ============================================================================

// RequireRole creates middleware that checks if user has required role
//
// Use this AFTER AuthMiddleware to restrict access based on role.
//
// Example usage:
//
//	// Only admins can access
//	adminRoutes := router.Group("/admin")
//	adminRoutes.Use(middleware.AuthMiddleware(jwtManager))
//	adminRoutes.Use(middleware.RequireRole("admin"))
//
//	// Providers and admins can access
//	providerRoutes := router.Group("/provider")
//	providerRoutes.Use(middleware.AuthMiddleware(jwtManager))
//	providerRoutes.Use(middleware.RequireRole("provider", "admin"))
func RequireRole(roles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Get user role from context (set by AuthMiddleware)
		userRole, exists := c.Get(UserRoleKey)
		if !exists {
			response.Unauthorized(c, "Authentication required")
			c.Abort()
			return
		}

		// Check if user's role is in the allowed roles
		roleStr := userRole.(string)
		allowed := false
		for _, role := range roles {
			if roleStr == role {
				allowed = true
				break
			}
		}

		if !allowed {
			response.Forbidden(c, "You don't have permission to access this resource")
			c.Abort()
			return
		}

		c.Next()
	}
}

// ============================================================================
// CONTEXT HELPERS
// ============================================================================
// Helper functions to extract user info from context in handlers

// GetUserID extracts the user ID from the request context
//
// Example usage in handler:
//
//	userID := middleware.GetUserID(c)
func GetUserID(c *gin.Context) string {
	if userID, exists := c.Get(UserIDKey); exists {
		return userID.(string)
	}
	return ""
}

// GetUserEmail extracts the user email from the request context
func GetUserEmail(c *gin.Context) string {
	if email, exists := c.Get(UserEmailKey); exists {
		return email.(string)
	}
	return ""
}

// GetUserRole extracts the user role from the request context
func GetUserRole(c *gin.Context) string {
	if role, exists := c.Get(UserRoleKey); exists {
		return role.(string)
	}
	return ""
}

// GetClaims extracts the full JWT claims from the request context
func GetClaims(c *gin.Context) *auth.Claims {
	if claims, exists := c.Get(ClaimsKey); exists {
		return claims.(*auth.Claims)
	}
	return nil
}

// IsAdmin checks if the current user is an admin
func IsAdmin(c *gin.Context) bool {
	return GetUserRole(c) == "admin"
}

// IsProvider checks if the current user is a provider
func IsProvider(c *gin.Context) bool {
	return GetUserRole(c) == "provider"
}

// IsSeeker checks if the current user is a seeker
func IsSeeker(c *gin.Context) bool {
	return GetUserRole(c) == "seeker"
}
