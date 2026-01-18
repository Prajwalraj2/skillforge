// ============================================================================
// Project Service - Project Management Business Logic
// ============================================================================
//
// PURPOSE:
// Contains project-related business logic:
// - Project CRUD
// - Status management
// - Validation
// - Moderation (admin)
//
// ============================================================================

package services

import (
	"errors"
	"time"

	"github.com/skillforge/api/internal/models"
	"github.com/skillforge/api/internal/repository"
)

// ============================================================================
// CUSTOM ERRORS
// ============================================================================

var (
	// ErrInvalidCategory is returned when project category is not allowed
	ErrInvalidCategory = errors.New("invalid project category")

	// ErrNotProjectOwner is returned when user tries to modify someone else's project
	ErrNotProjectOwner = errors.New("you don't own this project")

	// ErrProjectNotOpen is returned when trying to apply to non-open project
	ErrProjectNotOpen = errors.New("project is not accepting applications")

	// ErrInvalidStatusTransition is returned for invalid status changes
	ErrInvalidStatusTransition = errors.New("invalid status transition")
)

// ============================================================================
// REQUEST STRUCTS
// ============================================================================

// CreateProjectRequest contains data for creating a project
type CreateProjectRequest struct {
	Title            string   `json:"title" validate:"required,min=10"`
	Description      string   `json:"description" validate:"required,min=50"`
	Category         string   `json:"category" validate:"required"`
	Skills           []string `json:"skills" validate:"required,min=1"`
	DurationWeeks    int      `json:"duration_weeks" validate:"required,min=1,max=12"`
	HoursPerWeek     int      `json:"hours_per_week" validate:"required,min=5,max=40"`
	Deliverables     []string `json:"deliverables" validate:"required,min=1"`
	LearningOutcomes []string `json:"learning_outcomes" validate:"required,min=1"`
	MinTier          string   `json:"min_tier"`
}

// UpdateProjectRequest contains data for updating a project
type UpdateProjectRequest struct {
	Title            string   `json:"title"`
	Description      string   `json:"description"`
	Skills           []string `json:"skills"`
	DurationWeeks    int      `json:"duration_weeks"`
	HoursPerWeek     int      `json:"hours_per_week"`
	Deliverables     []string `json:"deliverables"`
	LearningOutcomes []string `json:"learning_outcomes"`
	MinTier          string   `json:"min_tier"`
}

// ============================================================================
// SERVICE INTERFACE
// ============================================================================

// ProjectService defines project management operations
type ProjectService interface {
	// Create creates a new project
	Create(providerID string, req *CreateProjectRequest) (*models.Project, error)

	// GetByID retrieves project by ID
	GetByID(id string) (*models.Project, error)

	// Update updates an existing project
	Update(userID, projectID string, req *UpdateProjectRequest) (*models.Project, error)

	// Delete deletes a project
	Delete(userID, projectID string) error

	// List retrieves projects with filters
	List(filter repository.ProjectFilter, page, pageSize int) ([]models.Project, int64, error)

	// ListByProvider retrieves projects for a provider
	ListByProvider(providerID string, page, pageSize int) ([]models.Project, int64, error)

	// Publish submits project for review
	Publish(userID, projectID string) error

	// Approve approves a pending project (admin)
	Approve(projectID string) error

	// Reject rejects a pending project (admin)
	Reject(projectID, reason string) error

	// ListPending lists pending projects (admin)
	ListPending(page, pageSize int) ([]models.Project, int64, error)
}

// ============================================================================
// SERVICE IMPLEMENTATION
// ============================================================================

type projectService struct {
	projectRepo repository.ProjectRepository
	userRepo    repository.UserRepository
}

// NewProjectService creates a new project service
func NewProjectService(projectRepo repository.ProjectRepository, userRepo repository.UserRepository) ProjectService {
	return &projectService{
		projectRepo: projectRepo,
		userRepo:    userRepo,
	}
}

// ============================================================================
// CRUD OPERATIONS
// ============================================================================

// Create creates a new project
func (s *projectService) Create(providerID string, req *CreateProjectRequest) (*models.Project, error) {
	// Validate category
	if !models.IsValidCategory(req.Category) {
		return nil, ErrInvalidCategory
	}

	// Set default tier if not provided
	minTier := req.MinTier
	if minTier == "" {
		minTier = models.TierSeedling
	}

	// Create project
	project := &models.Project{
		ProviderID:       providerID,
		Title:            req.Title,
		Description:      req.Description,
		Category:         req.Category,
		Skills:           req.Skills,
		DurationWeeks:    req.DurationWeeks,
		HoursPerWeek:     req.HoursPerWeek,
		Deliverables:     req.Deliverables,
		LearningOutcomes: req.LearningOutcomes,
		MinTier:          minTier,
		Status:           models.ProjectStatusDraft, // Start as draft
	}

	if err := s.projectRepo.Create(project); err != nil {
		return nil, err
	}

	// Reload with provider data
	return s.projectRepo.GetByID(project.ID)
}

// GetByID retrieves project by ID
func (s *projectService) GetByID(id string) (*models.Project, error) {
	return s.projectRepo.GetByID(id)
}

// Update updates an existing project
func (s *projectService) Update(userID, projectID string, req *UpdateProjectRequest) (*models.Project, error) {
	// Get project
	project, err := s.projectRepo.GetByID(projectID)
	if err != nil {
		return nil, err
	}

	// Check ownership
	if project.ProviderID != userID {
		return nil, ErrNotProjectOwner
	}

	// Can only update draft or rejected projects
	if project.Status != models.ProjectStatusDraft && project.Status != models.ProjectStatusApproved {
		return nil, ErrInvalidStatusTransition
	}

	// Update fields if provided
	if req.Title != "" {
		project.Title = req.Title
	}
	if req.Description != "" {
		project.Description = req.Description
	}
	if len(req.Skills) > 0 {
		project.Skills = req.Skills
	}
	if req.DurationWeeks > 0 {
		project.DurationWeeks = req.DurationWeeks
	}
	if req.HoursPerWeek > 0 {
		project.HoursPerWeek = req.HoursPerWeek
	}
	if len(req.Deliverables) > 0 {
		project.Deliverables = req.Deliverables
	}
	if len(req.LearningOutcomes) > 0 {
		project.LearningOutcomes = req.LearningOutcomes
	}
	if req.MinTier != "" {
		project.MinTier = req.MinTier
	}

	if err := s.projectRepo.Update(project); err != nil {
		return nil, err
	}

	return project, nil
}

// Delete deletes a project
func (s *projectService) Delete(userID, projectID string) error {
	// Get project
	project, err := s.projectRepo.GetByID(projectID)
	if err != nil {
		return err
	}

	// Check ownership
	if project.ProviderID != userID {
		return ErrNotProjectOwner
	}

	// Can only delete draft or cancelled projects
	if project.Status != models.ProjectStatusDraft && project.Status != models.ProjectStatusCancelled {
		return ErrInvalidStatusTransition
	}

	return s.projectRepo.Delete(projectID)
}

// ============================================================================
// LIST OPERATIONS
// ============================================================================

// List retrieves projects with filters
func (s *projectService) List(filter repository.ProjectFilter, page, pageSize int) ([]models.Project, int64, error) {
	return s.projectRepo.List(filter, page, pageSize)
}

// ListByProvider retrieves projects for a provider
func (s *projectService) ListByProvider(providerID string, page, pageSize int) ([]models.Project, int64, error) {
	return s.projectRepo.ListByProvider(providerID, page, pageSize)
}

// ListPending lists pending projects (admin)
func (s *projectService) ListPending(page, pageSize int) ([]models.Project, int64, error) {
	filter := repository.ProjectFilter{
		Status: models.ProjectStatusPendingReview,
	}
	return s.projectRepo.List(filter, page, pageSize)
}

// ============================================================================
// STATUS MANAGEMENT
// ============================================================================

// Publish submits project for review
func (s *projectService) Publish(userID, projectID string) error {
	// Get project
	project, err := s.projectRepo.GetByID(projectID)
	if err != nil {
		return err
	}

	// Check ownership
	if project.ProviderID != userID {
		return ErrNotProjectOwner
	}

	// Can only publish from draft status
	if project.Status != models.ProjectStatusDraft && project.Status != models.ProjectStatusApproved {
		return ErrInvalidStatusTransition
	}

	// If already approved, go directly to open
	if project.Status == models.ProjectStatusApproved {
		now := time.Now()
		project.Status = models.ProjectStatusOpen
		project.PublishedAt = &now
	} else {
		// Otherwise, submit for review
		project.Status = models.ProjectStatusPendingReview
	}

	return s.projectRepo.Update(project)
}

// Approve approves a pending project (admin)
func (s *projectService) Approve(projectID string) error {
	project, err := s.projectRepo.GetByID(projectID)
	if err != nil {
		return err
	}

	if project.Status != models.ProjectStatusPendingReview {
		return ErrInvalidStatusTransition
	}

	now := time.Now()
	project.Status = models.ProjectStatusOpen
	project.PublishedAt = &now
	project.ModeratedAt = &now

	return s.projectRepo.Update(project)
}

// Reject rejects a pending project (admin)
func (s *projectService) Reject(projectID, reason string) error {
	project, err := s.projectRepo.GetByID(projectID)
	if err != nil {
		return err
	}

	if project.Status != models.ProjectStatusPendingReview {
		return ErrInvalidStatusTransition
	}

	now := time.Now()
	project.Status = models.ProjectStatusDraft // Back to draft for editing
	project.ModerationNotes = reason
	project.ModeratedAt = &now

	return s.projectRepo.Update(project)
}

