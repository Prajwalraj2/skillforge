// ============================================================================
// User Handler - HTTP Handlers for User Management
// ============================================================================

package handlers

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"

	"github.com/skillforge/api/internal/middleware"
	"github.com/skillforge/api/internal/repository"
	"github.com/skillforge/api/internal/services"
	"github.com/skillforge/api/pkg/response"
)

// ============================================================================
// HANDLER STRUCT
// ============================================================================

type UserHandler struct {
	userService services.UserService
	validate    *validator.Validate
}

func NewUserHandler(userService services.UserService) *UserHandler {
	return &UserHandler{
		userService: userService,
		validate:    validator.New(),
	}
}

// ============================================================================
// GET PUBLIC PROFILE
// ============================================================================

// GetPublicProfile retrieves a user's public profile
// @Summary Get public profile
// @Description Get a user's public profile information
// @Tags users
// @Accept json
// @Produce json
// @Param id path string true "User ID"
// @Success 200 {object} response.Response{data=models.User}
// @Failure 404 {object} response.Response
// @Router /api/v1/users/{id} [get]
func (h *UserHandler) GetPublicProfile(c *gin.Context) {
	userID := c.Param("id")

	user, err := h.userService.GetPublicProfile(userID)
	if err != nil {
		if err == repository.ErrUserNotFound {
			response.NotFound(c, "User not found")
			return
		}
		response.InternalServerError(c, "Failed to get user")
		return
	}

	response.OK(c, "User profile retrieved", user)
}

// ============================================================================
// UPDATE PROFILE
// ============================================================================

// UpdateProfile updates the current user's profile
// @Summary Update profile
// @Description Update the authenticated user's profile
// @Tags users
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param request body services.UpdateProfileRequest true "Profile data"
// @Success 200 {object} response.Response{data=models.Profile}
// @Failure 400 {object} response.Response
// @Router /api/v1/users/profile [put]
func (h *UserHandler) UpdateProfile(c *gin.Context) {
	userID := middleware.GetUserID(c)
	userRole := middleware.GetUserRole(c)

	// Determine which profile to update based on role
	if userRole == "provider" {
		h.updateProviderProfile(c, userID)
	} else {
		h.updateSeekerProfile(c, userID)
	}
}

func (h *UserHandler) updateSeekerProfile(c *gin.Context, userID string) {
	var req services.UpdateProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", err.Error())
		return
	}

	profile, err := h.userService.UpdateProfile(userID, &req)
	if err != nil {
		response.InternalServerError(c, "Failed to update profile")
		return
	}

	response.OK(c, "Profile updated", profile)
}

func (h *UserHandler) updateProviderProfile(c *gin.Context, userID string) {
	var req services.UpdateProviderProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", err.Error())
		return
	}

	if err := h.validate.Struct(&req); err != nil {
		errors := formatValidationErrors(err)
		response.ValidationError(c, "Validation failed", errors)
		return
	}

	profile, err := h.userService.UpdateProviderProfile(userID, &req)
	if err != nil {
		response.InternalServerError(c, "Failed to update profile")
		return
	}

	response.OK(c, "Profile updated", profile)
}

// ============================================================================
// UPDATE AVATAR
// ============================================================================

// UpdateAvatar updates the current user's avatar
// @Summary Update avatar
// @Description Update the authenticated user's avatar URL
// @Tags users
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param request body map[string]string true "Avatar URL"
// @Success 200 {object} response.Response
// @Failure 400 {object} response.Response
// @Router /api/v1/users/avatar [put]
func (h *UserHandler) UpdateAvatar(c *gin.Context) {
	userID := middleware.GetUserID(c)

	var req struct {
		AvatarURL string `json:"avatar_url" validate:"required,url"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", err.Error())
		return
	}

	if err := h.userService.UpdateAvatar(userID, req.AvatarURL); err != nil {
		response.InternalServerError(c, "Failed to update avatar")
		return
	}

	response.OK(c, "Avatar updated", nil)
}

// ============================================================================
// ADMIN: LIST ALL USERS
// ============================================================================

// ListAll retrieves all users with pagination (admin only)
// @Summary List all users
// @Description Get all users with pagination (admin only)
// @Tags admin
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} response.Response{data=[]models.User}
// @Router /api/v1/admin/users [get]
func (h *UserHandler) ListAll(c *gin.Context) {
	page := getQueryInt(c, "page", 1)
	pageSize := getQueryInt(c, "page_size", 20)

	users, total, err := h.userService.List(page, pageSize)
	if err != nil {
		response.InternalServerError(c, "Failed to list users")
		return
	}

	meta := response.NewMeta(page, pageSize, total)
	response.SuccessWithMeta(c, http.StatusOK, "Users retrieved", users, meta)
}

// ============================================================================
// ADMIN: UPDATE ROLE
// ============================================================================

// UpdateRole updates a user's role (admin only)
// @Summary Update user role
// @Description Update a user's role (admin only)
// @Tags admin
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path string true "User ID"
// @Param request body map[string]string true "New role"
// @Success 200 {object} response.Response
// @Router /api/v1/admin/users/{id}/role [put]
func (h *UserHandler) UpdateRole(c *gin.Context) {
	userID := c.Param("id")

	var req struct {
		Role string `json:"role" validate:"required,oneof=seeker provider admin"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", err.Error())
		return
	}

	if err := h.validate.Struct(&req); err != nil {
		response.ValidationError(c, "Invalid role", nil)
		return
	}

	if err := h.userService.UpdateRole(userID, req.Role); err != nil {
		if err == repository.ErrUserNotFound {
			response.NotFound(c, "User not found")
			return
		}
		response.InternalServerError(c, "Failed to update role")
		return
	}

	response.OK(c, "Role updated", nil)
}

// ============================================================================
// ADMIN: UPDATE TIER
// ============================================================================

// UpdateTier updates a user's tier (admin only)
// @Summary Update user tier
// @Description Update a seeker's tier (admin only)
// @Tags admin
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path string true "User ID"
// @Param request body map[string]string true "New tier"
// @Success 200 {object} response.Response
// @Router /api/v1/admin/users/{id}/tier [put]
func (h *UserHandler) UpdateTier(c *gin.Context) {
	userID := c.Param("id")

	var req struct {
		Tier string `json:"tier" validate:"required,oneof=seedling growing established star"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", err.Error())
		return
	}

	if err := h.validate.Struct(&req); err != nil {
		response.ValidationError(c, "Invalid tier", nil)
		return
	}

	if err := h.userService.UpdateTier(userID, req.Tier); err != nil {
		if err == repository.ErrUserNotFound {
			response.NotFound(c, "User not found")
			return
		}
		response.InternalServerError(c, "Failed to update tier")
		return
	}

	response.OK(c, "Tier updated", nil)
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

// getQueryInt extracts an int query parameter with a default value
func getQueryInt(c *gin.Context, key string, defaultValue int) int {
	value := c.DefaultQuery(key, "")
	if value == "" {
		return defaultValue
	}

	var result int
	if _, err := c.GetQuery(key); err == false {
		return defaultValue
	}

	// Parse as int
	if _, err := c.GetQuery(key); err == false {
		return defaultValue
	}

	// Simple conversion
	for _, char := range value {
		if char >= '0' && char <= '9' {
			result = result*10 + int(char-'0')
		} else {
			return defaultValue
		}
	}

	if result == 0 {
		return defaultValue
	}
	return result
}
