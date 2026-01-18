// ============================================================================
// Application Handler - HTTP Handlers for Application Management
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

type ApplicationHandler struct {
	applicationService services.ApplicationService
	validate           *validator.Validate
}

func NewApplicationHandler(applicationService services.ApplicationService) *ApplicationHandler {
	return &ApplicationHandler{
		applicationService: applicationService,
		validate:           validator.New(),
	}
}

// ============================================================================
// APPLY TO PROJECT (SEEKER)
// ============================================================================

// Apply creates a new application for a project
// @Summary Apply to project
// @Description Submit an application to a project
// @Tags applications
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param request body services.ApplyRequest true "Application data"
// @Success 201 {object} response.Response{data=models.Application}
// @Failure 400 {object} response.Response
// @Failure 409 {object} response.Response
// @Router /api/v1/applications [post]
func (h *ApplicationHandler) Apply(c *gin.Context) {
	seekerID := middleware.GetUserID(c)

	var req services.ApplyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", err.Error())
		return
	}

	if err := h.validate.Struct(&req); err != nil {
		errors := formatValidationErrors(err)
		response.ValidationError(c, "Validation failed", errors)
		return
	}

	application, err := h.applicationService.Apply(seekerID, &req)
	if err != nil {
		handleApplicationError(c, err)
		return
	}

	response.Created(c, "Application submitted successfully", application)
}

// ============================================================================
// GET APPLICATION BY ID
// ============================================================================

// GetByID retrieves an application by ID
// @Summary Get application
// @Description Get a single application by ID
// @Tags applications
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path string true "Application ID"
// @Success 200 {object} response.Response{data=models.Application}
// @Failure 404 {object} response.Response
// @Router /api/v1/applications/{id} [get]
func (h *ApplicationHandler) GetByID(c *gin.Context) {
	applicationID := c.Param("id")
	userID := middleware.GetUserID(c)

	application, err := h.applicationService.GetByID(applicationID)
	if err != nil {
		if err == repository.ErrApplicationNotFound {
			response.NotFound(c, "Application not found")
			return
		}
		response.InternalServerError(c, "Failed to get application")
		return
	}

	// Check if user has access (either seeker or project provider)
	if application.SeekerID != userID && application.Project.ProviderID != userID {
		if !middleware.IsAdmin(c) {
			response.Forbidden(c, "You don't have access to this application")
			return
		}
	}

	response.OK(c, "Application retrieved", application)
}

// ============================================================================
// LIST MY APPLICATIONS (SEEKER)
// ============================================================================

// ListMyApplications retrieves the current user's applications
// @Summary List my applications
// @Description Get all applications submitted by the current user
// @Tags applications
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} response.Response{data=[]models.Application}
// @Router /api/v1/applications [get]
func (h *ApplicationHandler) ListMyApplications(c *gin.Context) {
	seekerID := middleware.GetUserID(c)

	page := getQueryInt(c, "page", 1)
	pageSize := getQueryInt(c, "page_size", 20)

	applications, total, err := h.applicationService.ListBySeeker(seekerID, page, pageSize)
	if err != nil {
		response.InternalServerError(c, "Failed to list applications")
		return
	}

	meta := response.NewMeta(page, pageSize, total)
	response.SuccessWithMeta(c, http.StatusOK, "Applications retrieved", applications, meta)
}

// ============================================================================
// LIST PROJECT APPLICATIONS (PROVIDER)
// ============================================================================

// ListProjectApplications retrieves applications for a specific project
// @Summary List project applications
// @Description Get all applications for a project (project owner only)
// @Tags applications
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path string true "Project ID"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} response.Response{data=[]models.Application}
// @Router /api/v1/projects/{id}/applications [get]
func (h *ApplicationHandler) ListProjectApplications(c *gin.Context) {
	projectID := c.Param("id")

	page := getQueryInt(c, "page", 1)
	pageSize := getQueryInt(c, "page_size", 20)

	// Note: Authorization check should verify provider owns this project
	// This is done at the route level with RequireRole middleware
	// Additional ownership check could be added here

	applications, total, err := h.applicationService.ListByProject(projectID, page, pageSize)
	if err != nil {
		response.InternalServerError(c, "Failed to list applications")
		return
	}

	meta := response.NewMeta(page, pageSize, total)
	response.SuccessWithMeta(c, http.StatusOK, "Applications retrieved", applications, meta)
}

// ============================================================================
// UPDATE APPLICATION STATUS (PROVIDER)
// ============================================================================

// UpdateStatus updates an application's status
// @Summary Update application status
// @Description Update application status (project owner only)
// @Tags applications
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path string true "Application ID"
// @Param request body services.UpdateApplicationStatusRequest true "Status update"
// @Success 200 {object} response.Response{data=models.Application}
// @Failure 400 {object} response.Response
// @Failure 403 {object} response.Response
// @Router /api/v1/applications/{id}/status [put]
func (h *ApplicationHandler) UpdateStatus(c *gin.Context) {
	providerID := middleware.GetUserID(c)
	applicationID := c.Param("id")

	var req services.UpdateApplicationStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", err.Error())
		return
	}

	if err := h.validate.Struct(&req); err != nil {
		errors := formatValidationErrors(err)
		response.ValidationError(c, "Validation failed", errors)
		return
	}

	application, err := h.applicationService.UpdateStatus(providerID, applicationID, &req)
	if err != nil {
		handleApplicationError(c, err)
		return
	}

	response.OK(c, "Application status updated", application)
}

// ============================================================================
// WITHDRAW APPLICATION (SEEKER)
// ============================================================================

// Withdraw withdraws an application
// @Summary Withdraw application
// @Description Withdraw a pending application (owner only)
// @Tags applications
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path string true "Application ID"
// @Success 200 {object} response.Response
// @Failure 400 {object} response.Response
// @Failure 403 {object} response.Response
// @Router /api/v1/applications/{id} [delete]
func (h *ApplicationHandler) Withdraw(c *gin.Context) {
	seekerID := middleware.GetUserID(c)
	applicationID := c.Param("id")

	if err := h.applicationService.Withdraw(seekerID, applicationID); err != nil {
		handleApplicationError(c, err)
		return
	}

	response.OK(c, "Application withdrawn", nil)
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

func handleApplicationError(c *gin.Context, err error) {
	switch err {
	case repository.ErrApplicationNotFound:
		response.NotFound(c, "Application not found")
	case repository.ErrAlreadyApplied:
		response.Conflict(c, "You have already applied to this project")
	case repository.ErrProjectNotFound:
		response.NotFound(c, "Project not found")
	case services.ErrNotApplicationOwner:
		response.Forbidden(c, "You don't own this application")
	case services.ErrNotProjectOwner:
		response.Forbidden(c, "You don't own this project")
	case services.ErrProjectNotOpen:
		response.BadRequest(c, "Project is not accepting applications", nil)
	case services.ErrInsufficientTier:
		response.Forbidden(c, "Your tier is too low for this project")
	case services.ErrCannotWithdraw:
		response.BadRequest(c, "This application cannot be withdrawn", nil)
	default:
		response.InternalServerError(c, "An error occurred")
	}
}
