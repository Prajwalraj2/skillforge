// ============================================================================
// Auth Handler - HTTP Handlers for Authentication
// ============================================================================
//
// PURPOSE:
// Handles HTTP requests for authentication endpoints.
// Translates HTTP requests into service calls and formats responses.
//
// ARCHITECTURE:
// HTTP Request → Handler → Service → Repository → Database
//
// The handler:
// - Parses and validates HTTP request
// - Calls the appropriate service method
// - Formats HTTP response
// - Handles errors
//
// ============================================================================

package handlers

import (
	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"

	"github.com/skillforge/api/internal/middleware"
	"github.com/skillforge/api/internal/repository"
	"github.com/skillforge/api/internal/services"
	"github.com/skillforge/api/pkg/auth"
	"github.com/skillforge/api/pkg/response"
)

// ============================================================================
// HANDLER STRUCT
// ============================================================================

// AuthHandler handles authentication HTTP requests
type AuthHandler struct {
	authService services.AuthService
	validate    *validator.Validate
}

// NewAuthHandler creates a new auth handler
func NewAuthHandler(authService services.AuthService) *AuthHandler {
	return &AuthHandler{
		authService: authService,
		validate:    validator.New(),
	}
}

// ============================================================================
// REGISTER
// ============================================================================

// Register handles user registration
// @Summary Register a new user
// @Description Create a new user account
// @Tags auth
// @Accept json
// @Produce json
// @Param request body services.RegisterRequest true "Registration data"
// @Success 201 {object} response.Response{data=services.AuthResponse}
// @Failure 400 {object} response.Response
// @Failure 409 {object} response.Response
// @Router /api/v1/auth/register [post]
func (h *AuthHandler) Register(c *gin.Context) {
	// Parse request body
	var req services.RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", err.Error())
		return
	}

	// Validate request
	if err := h.validate.Struct(&req); err != nil {
		errors := formatValidationErrors(err)
		response.ValidationError(c, "Validation failed", errors)
		return
	}

	// Provider must have company name
	if req.Role == "provider" && req.CompanyName == "" {
		response.ValidationError(c, "Validation failed", map[string]string{
			"company_name": "Company name is required for providers",
		})
		return
	}

	// Call service
	result, err := h.authService.Register(&req)
	if err != nil {
		handleAuthError(c, err)
		return
	}

	// Return success
	response.Created(c, "Registration successful", result)
}

// ============================================================================
// LOGIN
// ============================================================================

// Login handles user login
// @Summary Login user
// @Description Authenticate user and return tokens
// @Tags auth
// @Accept json
// @Produce json
// @Param request body services.LoginRequest true "Login credentials"
// @Success 200 {object} response.Response{data=services.AuthResponse}
// @Failure 400 {object} response.Response
// @Failure 401 {object} response.Response
// @Router /api/v1/auth/login [post]
func (h *AuthHandler) Login(c *gin.Context) {
	// Parse request body
	var req services.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", err.Error())
		return
	}

	// Validate request
	if err := h.validate.Struct(&req); err != nil {
		errors := formatValidationErrors(err)
		response.ValidationError(c, "Validation failed", errors)
		return
	}

	// Call service
	result, err := h.authService.Login(&req)
	if err != nil {
		handleAuthError(c, err)
		return
	}

	// Return success
	response.OK(c, "Login successful", result)
}

// ============================================================================
// REFRESH TOKEN
// ============================================================================

// RefreshToken handles token refresh
// @Summary Refresh access token
// @Description Get new access token using refresh token
// @Tags auth
// @Accept json
// @Produce json
// @Param request body map[string]string true "Refresh token"
// @Success 200 {object} response.Response{data=services.AuthResponse}
// @Failure 401 {object} response.Response
// @Router /api/v1/auth/refresh [post]
func (h *AuthHandler) RefreshToken(c *gin.Context) {
	// Parse request body
	var req struct {
		RefreshToken string `json:"refresh_token" validate:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", err.Error())
		return
	}

	// Validate
	if req.RefreshToken == "" {
		response.BadRequest(c, "Refresh token is required", nil)
		return
	}

	// Call service
	result, err := h.authService.RefreshToken(req.RefreshToken)
	if err != nil {
		handleAuthError(c, err)
		return
	}

	// Return success
	response.OK(c, "Token refreshed", result)
}

// ============================================================================
// ME (GET CURRENT USER)
// ============================================================================

// Me returns the current authenticated user
// @Summary Get current user
// @Description Get the currently authenticated user's info
// @Tags auth
// @Accept json
// @Produce json
// @Security BearerAuth
// @Success 200 {object} response.Response{data=models.User}
// @Failure 401 {object} response.Response
// @Router /api/v1/auth/me [get]
func (h *AuthHandler) Me(c *gin.Context) {
	// Get user ID from context (set by auth middleware)
	userID := middleware.GetUserID(c)
	if userID == "" {
		response.Unauthorized(c, "Not authenticated")
		return
	}

	// Get user from service
	user, err := h.authService.GetUserByID(userID)
	if err != nil {
		response.InternalServerError(c, "Failed to get user")
		return
	}

	// Return success
	response.OK(c, "User retrieved", user)
}

// ============================================================================
// LOGOUT
// ============================================================================

// Logout handles user logout
// @Summary Logout user
// @Description Invalidate user session (client should discard tokens)
// @Tags auth
// @Accept json
// @Produce json
// @Security BearerAuth
// @Success 200 {object} response.Response
// @Router /api/v1/auth/logout [post]
func (h *AuthHandler) Logout(c *gin.Context) {
	// In a JWT-based system, logout is handled client-side by discarding tokens
	// For enhanced security, you could:
	// - Add tokens to a blacklist in Redis
	// - Track active sessions and invalidate them
	// For now, we just return success

	response.OK(c, "Logout successful", nil)
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

// handleAuthError converts service errors to HTTP responses
func handleAuthError(c *gin.Context, err error) {
	switch err {
	case services.ErrInvalidCredentials:
		response.Unauthorized(c, "Invalid email or password")
	case repository.ErrEmailExists:
		response.Conflict(c, "Email already registered")
	case repository.ErrUserNotFound:
		response.NotFound(c, "User not found")
	case auth.ErrExpiredToken:
		response.Unauthorized(c, "Token has expired")
	case auth.ErrInvalidToken:
		response.Unauthorized(c, "Invalid token")
	case auth.ErrPasswordTooShort:
		response.ValidationError(c, "Password too short", map[string]string{
			"password": "Password must be at least 8 characters",
		})
	default:
		response.InternalServerError(c, "An error occurred")
	}
}

// formatValidationErrors converts validator errors to a map
func formatValidationErrors(err error) map[string]string {
	errors := make(map[string]string)

	if validationErrors, ok := err.(validator.ValidationErrors); ok {
		for _, e := range validationErrors {
			field := e.Field()
			switch e.Tag() {
			case "required":
				errors[field] = field + " is required"
			case "email":
				errors[field] = "Invalid email format"
			case "min":
				errors[field] = field + " is too short"
			case "max":
				errors[field] = field + " is too long"
			case "oneof":
				errors[field] = "Invalid value for " + field
			default:
				errors[field] = "Invalid value for " + field
			}
		}
	}

	return errors
}
