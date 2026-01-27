// ============================================================================
// Project Handler - HTTP Handlers for Project Management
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

type ProjectHandler struct {
	projectService services.ProjectService
	validate       *validator.Validate
}

func NewProjectHandler(projectService services.ProjectService) *ProjectHandler {
	return &ProjectHandler{
		projectService: projectService,
		validate:       validator.New(),
	}
}

// ============================================================================
// LIST PROJECTS (PUBLIC)
// ============================================================================

// List retrieves all open projects with filters
// @Summary List projects
// @Description Get all open projects with optional filters
// @Tags projects
// @Accept json
// @Produce json
// @Param category query string false "Filter by category"
// @Param skills query []string false "Filter by skills"
// @Param search query string false "Search in title/description"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} response.Response{data=[]models.Project}
// @Router /api/v1/projects [get]
func (h *ProjectHandler) List(c *gin.Context) {
	// Build filter from query params
	filter := repository.ProjectFilter{
		Category:    c.Query("category"),
		SearchQuery: c.Query("search"),
		Status:      c.Query("status"), // If not provided, defaults to "open" in repository
	}

	// Skills is an array
	if skills := c.QueryArray("skills"); len(skills) > 0 {
		filter.Skills = skills
	}

	page := getQueryInt(c, "page", 1)
	pageSize := getQueryInt(c, "page_size", 20)

	projects, total, err := h.projectService.List(filter, page, pageSize)
	if err != nil {
		response.InternalServerError(c, "Failed to list projects")
		return
	}

	meta := response.NewMeta(page, pageSize, total)
	response.SuccessWithMeta(c, http.StatusOK, "Projects retrieved", projects, meta)
}

// ============================================================================
// GET PROJECT BY ID (PUBLIC)
// ============================================================================

// GetByID retrieves a project by ID
// @Summary Get project
// @Description Get a single project by ID
// @Tags projects
// @Accept json
// @Produce json
// @Param id path string true "Project ID"
// @Success 200 {object} response.Response{data=models.Project}
// @Failure 404 {object} response.Response
// @Router /api/v1/projects/{id} [get]
func (h *ProjectHandler) GetByID(c *gin.Context) {
	projectID := c.Param("id")

	project, err := h.projectService.GetByID(projectID)
	if err != nil {
		if err == repository.ErrProjectNotFound {
			response.NotFound(c, "Project not found")
			return
		}
		response.InternalServerError(c, "Failed to get project")
		return
	}

	response.OK(c, "Project retrieved", project)
}

// ============================================================================
// LIST MY PROJECTS (PROVIDER)
// ============================================================================

// ListMyProjects retrieves all projects owned by the authenticated provider
// @Summary List my projects
// @Description Get all projects owned by the authenticated user (provider only)
// @Tags projects
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param status query string false "Filter by status"
// @Param page query int false "Page number" default(1)
// @Param page_size query int false "Page size" default(20)
// @Success 200 {object} response.Response{data=[]models.Project}
// @Router /api/v1/provider/projects [get]
func (h *ProjectHandler) ListMyProjects(c *gin.Context) {
	providerID := middleware.GetUserID(c)

	page := getQueryInt(c, "page", 1)
	pageSize := getQueryInt(c, "page_size", 20)

	projects, total, err := h.projectService.ListByProvider(providerID, page, pageSize)
	if err != nil {
		response.InternalServerError(c, "Failed to list projects")
		return
	}

	meta := response.NewMeta(page, pageSize, total)
	response.SuccessWithMeta(c, http.StatusOK, "Your projects retrieved", projects, meta)
}

// ============================================================================
// CREATE PROJECT (PROVIDER)
// ============================================================================

// Create creates a new project
// @Summary Create project
// @Description Create a new project (provider only)
// @Tags projects
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param request body services.CreateProjectRequest true "Project data"
// @Success 201 {object} response.Response{data=models.Project}
// @Failure 400 {object} response.Response
// @Router /api/v1/projects [post]
func (h *ProjectHandler) Create(c *gin.Context) {
	providerID := middleware.GetUserID(c)

	var req services.CreateProjectRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", err.Error())
		return
	}

	if err := h.validate.Struct(&req); err != nil {
		errors := formatValidationErrors(err)
		response.ValidationError(c, "Validation failed", errors)
		return
	}

	project, err := h.projectService.Create(providerID, &req)
	if err != nil {
		if err == services.ErrInvalidCategory {
			response.BadRequest(c, "Invalid category", nil)
			return
		}
		response.InternalServerError(c, "Failed to create project")
		return
	}

	response.Created(c, "Project created", project)
}

// ============================================================================
// UPDATE PROJECT (PROVIDER)
// ============================================================================

// Update updates an existing project
// @Summary Update project
// @Description Update a project (owner only)
// @Tags projects
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path string true "Project ID"
// @Param request body services.UpdateProjectRequest true "Project data"
// @Success 200 {object} response.Response{data=models.Project}
// @Failure 400 {object} response.Response
// @Failure 403 {object} response.Response
// @Failure 404 {object} response.Response
// @Router /api/v1/projects/{id} [put]
func (h *ProjectHandler) Update(c *gin.Context) {
	providerID := middleware.GetUserID(c)
	projectID := c.Param("id")

	var req services.UpdateProjectRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", err.Error())
		return
	}

	project, err := h.projectService.Update(providerID, projectID, &req)
	if err != nil {
		handleProjectError(c, err)
		return
	}

	response.OK(c, "Project updated", project)
}

// ============================================================================
// DELETE PROJECT (PROVIDER)
// ============================================================================

// Delete deletes a project
// @Summary Delete project
// @Description Delete a project (owner only, draft/cancelled only)
// @Tags projects
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path string true "Project ID"
// @Success 204 "No Content"
// @Failure 403 {object} response.Response
// @Failure 404 {object} response.Response
// @Router /api/v1/projects/{id} [delete]
func (h *ProjectHandler) Delete(c *gin.Context) {
	providerID := middleware.GetUserID(c)
	projectID := c.Param("id")

	if err := h.projectService.Delete(providerID, projectID); err != nil {
		handleProjectError(c, err)
		return
	}

	response.NoContent(c)
}

// ============================================================================
// PUBLISH PROJECT (PROVIDER)
// ============================================================================

// Publish submits a project for review
// @Summary Publish project
// @Description Submit a project for review or go live (owner only)
// @Tags projects
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path string true "Project ID"
// @Success 200 {object} response.Response
// @Failure 403 {object} response.Response
// @Router /api/v1/projects/{id}/publish [post]
func (h *ProjectHandler) Publish(c *gin.Context) {
	providerID := middleware.GetUserID(c)
	projectID := c.Param("id")

	if err := h.projectService.Publish(providerID, projectID); err != nil {
		handleProjectError(c, err)
		return
	}

	response.OK(c, "Project submitted for review", nil)
}

// ============================================================================
// ADMIN: LIST PENDING
// ============================================================================

// ListPending lists pending projects for moderation
// @Summary List pending projects
// @Description Get projects pending moderation (admin only)
// @Tags admin
// @Accept json
// @Produce json
// @Security BearerAuth
// @Success 200 {object} response.Response{data=[]models.Project}
// @Router /api/v1/admin/projects/pending [get]
func (h *ProjectHandler) ListPending(c *gin.Context) {
	page := getQueryInt(c, "page", 1)
	pageSize := getQueryInt(c, "page_size", 20)

	projects, total, err := h.projectService.ListPending(page, pageSize)
	if err != nil {
		response.InternalServerError(c, "Failed to list projects")
		return
	}

	meta := response.NewMeta(page, pageSize, total)
	response.SuccessWithMeta(c, http.StatusOK, "Pending projects retrieved", projects, meta)
}

// ============================================================================
// ADMIN: APPROVE
// ============================================================================

// Approve approves a pending project
// @Summary Approve project
// @Description Approve a pending project (admin only)
// @Tags admin
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path string true "Project ID"
// @Success 200 {object} response.Response
// @Router /api/v1/admin/projects/{id}/approve [post]
func (h *ProjectHandler) Approve(c *gin.Context) {
	projectID := c.Param("id")

	if err := h.projectService.Approve(projectID); err != nil {
		handleProjectError(c, err)
		return
	}

	response.OK(c, "Project approved", nil)
}

// ============================================================================
// ADMIN: REJECT
// ============================================================================

// Reject rejects a pending project
// @Summary Reject project
// @Description Reject a pending project (admin only)
// @Tags admin
// @Accept json
// @Produce json
// @Security BearerAuth
// @Param id path string true "Project ID"
// @Param request body map[string]string true "Rejection reason"
// @Success 200 {object} response.Response
// @Router /api/v1/admin/projects/{id}/reject [post]
func (h *ProjectHandler) Reject(c *gin.Context) {
	projectID := c.Param("id")

	var req struct {
		Reason string `json:"reason"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, "Invalid request body", nil)
		return
	}

	if err := h.projectService.Reject(projectID, req.Reason); err != nil {
		handleProjectError(c, err)
		return
	}

	response.OK(c, "Project rejected", nil)
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

func handleProjectError(c *gin.Context, err error) {
	switch err {
	case repository.ErrProjectNotFound:
		response.NotFound(c, "Project not found")
	case services.ErrNotProjectOwner:
		response.Forbidden(c, "You don't own this project")
	case services.ErrInvalidCategory:
		response.BadRequest(c, "Invalid category", nil)
	case services.ErrInvalidStatusTransition:
		response.BadRequest(c, "Invalid operation for current project status", nil)
	default:
		response.InternalServerError(c, "An error occurred")
	}
}
