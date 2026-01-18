// ============================================================================
// Application Service - Application Management Business Logic
// ============================================================================
//
// PURPOSE:
// Contains application-related business logic:
// - Applying to projects
// - Viewing applications
// - Status updates
// - Withdrawal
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
	// ErrCannotApply is returned when seeker cannot apply to project
	ErrCannotApply = errors.New("you cannot apply to this project")

	// ErrNotApplicationOwner is returned when user tries to access someone else's application
	ErrNotApplicationOwner = errors.New("you don't own this application")

	// ErrCannotWithdraw is returned when application cannot be withdrawn
	ErrCannotWithdraw = errors.New("this application cannot be withdrawn")

	// ErrInsufficientTier is returned when seeker's tier is too low
	ErrInsufficientTier = errors.New("your tier is too low for this project")
)

// ============================================================================
// REQUEST STRUCTS
// ============================================================================

// ApplyRequest contains data for applying to a project
type ApplyRequest struct {
	ProjectID      string   `json:"project_id" validate:"required"`
	CoverLetter    string   `json:"cover_letter" validate:"required,min=50"`
	PortfolioLinks []string `json:"portfolio_links"`
}

// UpdateApplicationStatusRequest contains data for status update
type UpdateApplicationStatusRequest struct {
	Status              string  `json:"status" validate:"required"`
	RejectionReason     string  `json:"rejection_reason"`
	TrialTaskDesc       string  `json:"trial_task_description"`
	TrialTaskDeadline   *string `json:"trial_task_deadline"` // ISO 8601 format
}

// ============================================================================
// SERVICE INTERFACE
// ============================================================================

// ApplicationService defines application management operations
type ApplicationService interface {
	// Apply creates a new application
	Apply(seekerID string, req *ApplyRequest) (*models.Application, error)

	// GetByID retrieves application by ID
	GetByID(id string) (*models.Application, error)

	// ListBySeeker retrieves applications for a seeker
	ListBySeeker(seekerID string, page, pageSize int) ([]models.Application, int64, error)

	// ListByProject retrieves applications for a project
	ListByProject(projectID string, page, pageSize int) ([]models.Application, int64, error)

	// UpdateStatus updates application status (provider)
	UpdateStatus(providerID, applicationID string, req *UpdateApplicationStatusRequest) (*models.Application, error)

	// Withdraw withdraws an application (seeker)
	Withdraw(seekerID, applicationID string) error
}

// ============================================================================
// SERVICE IMPLEMENTATION
// ============================================================================

type applicationService struct {
	applicationRepo repository.ApplicationRepository
	projectRepo     repository.ProjectRepository
	userRepo        repository.UserRepository
}

// NewApplicationService creates a new application service
func NewApplicationService(
	applicationRepo repository.ApplicationRepository,
	projectRepo repository.ProjectRepository,
	userRepo repository.UserRepository,
) ApplicationService {
	return &applicationService{
		applicationRepo: applicationRepo,
		projectRepo:     projectRepo,
		userRepo:        userRepo,
	}
}

// ============================================================================
// APPLICATION OPERATIONS
// ============================================================================

// Apply creates a new application
func (s *applicationService) Apply(seekerID string, req *ApplyRequest) (*models.Application, error) {
	// Get project
	project, err := s.projectRepo.GetByID(req.ProjectID)
	if err != nil {
		return nil, err
	}

	// Check project is open
	if !project.IsOpen() {
		return nil, ErrProjectNotOpen
	}

	// Get seeker
	seeker, err := s.userRepo.GetByID(seekerID)
	if err != nil {
		return nil, err
	}

	// Check seeker tier
	if !project.CanApply(seeker.Tier) {
		return nil, ErrInsufficientTier
	}

	// Check if already applied
	hasApplied, err := s.applicationRepo.HasApplied(seekerID, req.ProjectID)
	if err != nil {
		return nil, err
	}
	if hasApplied {
		return nil, repository.ErrAlreadyApplied
	}

	// Create application
	application := &models.Application{
		ProjectID:      req.ProjectID,
		SeekerID:       seekerID,
		CoverLetter:    req.CoverLetter,
		PortfolioLinks: req.PortfolioLinks,
		Status:         models.ApplicationStatusPending,
	}

	if err := s.applicationRepo.Create(application); err != nil {
		return nil, err
	}

	// Reload with related data
	return s.applicationRepo.GetByID(application.ID)
}

// GetByID retrieves application by ID
func (s *applicationService) GetByID(id string) (*models.Application, error) {
	return s.applicationRepo.GetByID(id)
}

// ListBySeeker retrieves applications for a seeker
func (s *applicationService) ListBySeeker(seekerID string, page, pageSize int) ([]models.Application, int64, error) {
	return s.applicationRepo.ListBySeeker(seekerID, page, pageSize)
}

// ListByProject retrieves applications for a project
func (s *applicationService) ListByProject(projectID string, page, pageSize int) ([]models.Application, int64, error) {
	return s.applicationRepo.ListByProject(projectID, page, pageSize)
}

// UpdateStatus updates application status
func (s *applicationService) UpdateStatus(providerID, applicationID string, req *UpdateApplicationStatusRequest) (*models.Application, error) {
	// Get application
	application, err := s.applicationRepo.GetByID(applicationID)
	if err != nil {
		return nil, err
	}

	// Verify provider owns the project
	if application.Project.ProviderID != providerID {
		return nil, ErrNotProjectOwner
	}

	// Update status
	application.Status = req.Status

	// Set timestamps
	now := time.Now()
	if application.ReviewedAt == nil {
		application.ReviewedAt = &now
	}

	// Handle status-specific fields
	switch req.Status {
	case models.ApplicationStatusRejected:
		application.RejectionReason = req.RejectionReason
		application.ResolvedAt = &now

	case models.ApplicationStatusAccepted:
		application.ResolvedAt = &now

	case models.ApplicationStatusTrialTask:
		application.TrialTaskDescription = req.TrialTaskDesc
		if req.TrialTaskDeadline != nil {
			deadline, err := time.Parse(time.RFC3339, *req.TrialTaskDeadline)
			if err == nil {
				application.TrialTaskDeadline = &deadline
			}
		}
	}

	if err := s.applicationRepo.Update(application); err != nil {
		return nil, err
	}

	return application, nil
}

// Withdraw withdraws an application
func (s *applicationService) Withdraw(seekerID, applicationID string) error {
	// Get application
	application, err := s.applicationRepo.GetByID(applicationID)
	if err != nil {
		return err
	}

	// Verify ownership
	if application.SeekerID != seekerID {
		return ErrNotApplicationOwner
	}

	// Check if can withdraw
	if !application.CanWithdraw() {
		return ErrCannotWithdraw
	}

	// Update status to withdrawn
	application.Status = models.ApplicationStatusWithdrawn
	return s.applicationRepo.Update(application)
}

