// ============================================================================
// Router Setup - API Route Definitions
// ============================================================================
//
// PURPOSE:
// Configures all HTTP routes for the API. This is the central place where
// all endpoints are defined and connected to their handlers.
//
// ROUTE ORGANIZATION:
// Routes are organized in groups:
// - /api/v1/auth/* - Authentication (login, register, etc.)
// - /api/v1/users/* - User management
// - /api/v1/projects/* - Project management
// - /api/v1/applications/* - Application management
// - /api/v1/reviews/* - Review management
//
// WHY API VERSIONING (/api/v1)?
// 1. Allows breaking changes in v2 without affecting v1 users
// 2. Clients can migrate at their own pace
// 3. Professional API design practice
//
// MIDDLEWARE LAYERS:
// 1. Global (all routes): Logger, Recovery, CORS
// 2. Protected (authenticated routes): Auth middleware
// 3. Role-specific: RequireRole middleware
//
// ============================================================================

package router

import (
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"go.uber.org/zap"
	"gorm.io/gorm"

	"github.com/skillforge/api/internal/config"
	"github.com/skillforge/api/internal/handlers"
	"github.com/skillforge/api/internal/middleware"
	"github.com/skillforge/api/internal/repository"
	"github.com/skillforge/api/internal/services"
	"github.com/skillforge/api/pkg/auth"
	"github.com/skillforge/api/pkg/response"
)

// ============================================================================
// ROUTER SETUP
// ============================================================================

// SetupRouter creates and configures the Gin router with all routes
//
// This function:
// 1. Creates the Gin engine
// 2. Applies global middleware
// 3. Sets up all route groups
// 4. Wires up handlers with their dependencies
//
// Parameters:
// - db: Database connection
// - cfg: Application configuration
// - logger: Zap logger
//
// Returns:
// - *gin.Engine: Configured router ready to serve requests
func SetupRouter(db *gorm.DB, cfg *config.Config, logger *zap.Logger) *gin.Engine {
	// ========================================================================
	// Step 1: Create Gin engine
	// ========================================================================

	// Set Gin mode based on environment
	if cfg.Server.IsProduction() {
		gin.SetMode(gin.ReleaseMode)
	} else {
		gin.SetMode(gin.DebugMode)
	}

	router := gin.New() // Use New() instead of Default() for custom middleware

	// ========================================================================
	// Step 2: Apply global middleware
	// ========================================================================
	// These run on EVERY request

	// Recovery middleware - catches panics
	router.Use(middleware.RecoveryMiddleware(logger))

	// Logger middleware - logs all requests
	router.Use(middleware.LoggerMiddleware(logger))

	// CORS middleware - handles cross-origin requests
	router.Use(setupCORS(cfg.CORS.AllowedOrigins))

	// ========================================================================
	// Step 3: Initialize dependencies (Dependency Injection)
	// ========================================================================
	// This is where we wire up all the components

	// JWT Manager for authentication
	jwtManager := auth.NewJWTManager(
		cfg.JWT.Secret,
		cfg.JWT.AccessExpiry,
		cfg.JWT.RefreshExpiry,
	)

	// Repositories (database access layer)
	userRepo := repository.NewUserRepository(db)
	projectRepo := repository.NewProjectRepository(db)
	applicationRepo := repository.NewApplicationRepository(db)

	// Services (business logic layer)
	authService := services.NewAuthService(userRepo, jwtManager)
	userService := services.NewUserService(userRepo)
	projectService := services.NewProjectService(projectRepo, userRepo)
	applicationService := services.NewApplicationService(applicationRepo, projectRepo, userRepo)

	// Handlers (HTTP layer)
	authHandler := handlers.NewAuthHandler(authService)
	userHandler := handlers.NewUserHandler(userService)
	projectHandler := handlers.NewProjectHandler(projectService)
	applicationHandler := handlers.NewApplicationHandler(applicationService)

	// ========================================================================
	// Step 4: Health check endpoint (no auth required)
	// ========================================================================

	router.GET("/health", func(c *gin.Context) {
		// Check database connection
		if err := config.HealthCheck(db); err != nil {
			response.Error(c, 503, "Database unhealthy", "UNHEALTHY", nil)
			return
		}
		response.OK(c, "Service is healthy", gin.H{
			"status":    "healthy",
			"timestamp": time.Now().UTC(),
		})
	})

	// ========================================================================
	// Step 5: API v1 routes
	// ========================================================================

	v1 := router.Group("/api/v1")
	{
		// ====================================================================
		// Authentication routes (public)
		// ====================================================================
		authRoutes := v1.Group("/auth")
		{
			authRoutes.POST("/register", authHandler.Register)
			authRoutes.POST("/login", authHandler.Login)
			authRoutes.POST("/refresh", authHandler.RefreshToken)
		}

		// ====================================================================
		// Public routes (no auth required)
		// ====================================================================

		// Public project listing
		v1.GET("/projects", projectHandler.List)
		v1.GET("/projects/:id", projectHandler.GetByID)

		// Public user profiles
		v1.GET("/users/:id", userHandler.GetPublicProfile)

		// ====================================================================
		// Protected routes (auth required)
		// ====================================================================
		protected := v1.Group("/")
		protected.Use(middleware.AuthMiddleware(jwtManager))
		{
			// ----------------------------------------------------------------
			// Auth routes (authenticated)
			// ----------------------------------------------------------------
			protected.GET("/auth/me", authHandler.Me)
			protected.POST("/auth/logout", authHandler.Logout)

			// ----------------------------------------------------------------
			// User routes
			// ----------------------------------------------------------------
			protected.PUT("/users/profile", userHandler.UpdateProfile)
			protected.PUT("/users/avatar", userHandler.UpdateAvatar)

			// ----------------------------------------------------------------
			// Application routes (seekers)
			// ----------------------------------------------------------------
			protected.GET("/applications", applicationHandler.ListMyApplications)
			protected.POST("/applications", applicationHandler.Apply)
			protected.GET("/applications/:id", applicationHandler.GetByID)
			protected.DELETE("/applications/:id", applicationHandler.Withdraw)

			// ----------------------------------------------------------------
			// Provider-only routes
			// ----------------------------------------------------------------
			providerRoutes := protected.Group("/")
			providerRoutes.Use(middleware.RequireRole("provider", "admin"))
			{
				// Project management
				providerRoutes.GET("/provider/projects", projectHandler.ListMyProjects) // Provider's own projects
				providerRoutes.POST("/projects", projectHandler.Create)
				providerRoutes.PUT("/projects/:id", projectHandler.Update)
				providerRoutes.DELETE("/projects/:id", projectHandler.Delete)
				providerRoutes.POST("/projects/:id/publish", projectHandler.Publish)

				// View applications for their projects
				providerRoutes.GET("/projects/:id/applications", applicationHandler.ListProjectApplications)
				providerRoutes.PUT("/applications/:id/status", applicationHandler.UpdateStatus)
			}

			// ----------------------------------------------------------------
			// Admin-only routes
			// ----------------------------------------------------------------
			adminRoutes := protected.Group("/admin")
			adminRoutes.Use(middleware.RequireRole("admin"))
			{
				// Project moderation
				adminRoutes.GET("/projects/pending", projectHandler.ListPending)
				adminRoutes.POST("/projects/:id/approve", projectHandler.Approve)
				adminRoutes.POST("/projects/:id/reject", projectHandler.Reject)

				// User management
				adminRoutes.GET("/users", userHandler.ListAll)
				adminRoutes.PUT("/users/:id/role", userHandler.UpdateRole)
				adminRoutes.PUT("/users/:id/tier", userHandler.UpdateTier)
			}
		}
	}

	return router
}

// ============================================================================
// CORS CONFIGURATION
// ============================================================================

// setupCORS configures Cross-Origin Resource Sharing
//
// CORS is needed because:
// - Frontend (localhost:5173) and Backend (localhost:3000) are different origins
// - Browsers block cross-origin requests by default
// - CORS headers tell browser it's OK to make the request
func setupCORS(allowedOrigins []string) gin.HandlerFunc {
	return cors.New(cors.Config{
		// Which origins can make requests
		AllowOrigins: allowedOrigins,

		// Which HTTP methods are allowed
		AllowMethods: []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},

		// Which headers can be sent
		AllowHeaders: []string{
			"Origin",
			"Content-Type",
			"Accept",
			"Authorization",
			"X-Requested-With",
		},

		// Which headers are exposed to the client
		ExposeHeaders: []string{
			"Content-Length",
			"X-Request-ID",
		},

		// Allow credentials (cookies, auth headers)
		AllowCredentials: true,

		// Cache preflight requests for 12 hours
		MaxAge: 12 * time.Hour,
	})
}
