// ============================================================================
// Application Repository - Database Access Layer for Applications
// ============================================================================
//
// PURPOSE:
// Handles all database operations for project applications.
// Applications connect seekers to projects they want to work on.
//
// KEY OPERATIONS:
// - Create application (seeker applies)
// - List applications (by seeker or by project)
// - Update status (provider accepts/rejects)
// - Check if already applied
//
// ============================================================================

package repository

import (
	"errors"

	"gorm.io/gorm"

	"github.com/skillforge/api/internal/models"
)

// ============================================================================
// CUSTOM ERRORS
// ============================================================================

var (
	// ErrApplicationNotFound is returned when an application doesn't exist
	ErrApplicationNotFound = errors.New("application not found")

	// ErrAlreadyApplied is returned when seeker has already applied to project
	ErrAlreadyApplied = errors.New("you have already applied to this project")
)

// ============================================================================
// REPOSITORY INTERFACE
// ============================================================================

// ApplicationRepository defines the interface for application database operations
type ApplicationRepository interface {
	// Create inserts a new application
	Create(application *models.Application) error

	// GetByID retrieves an application by ID
	GetByID(id string) (*models.Application, error)

	// Update updates an existing application
	Update(application *models.Application) error

	// Delete removes an application (withdrawal)
	Delete(id string) error

	// ListBySeeker retrieves applications for a specific seeker
	ListBySeeker(seekerID string, page, pageSize int) ([]models.Application, int64, error)

	// ListByProject retrieves applications for a specific project
	ListByProject(projectID string, page, pageSize int) ([]models.Application, int64, error)

	// HasApplied checks if seeker has already applied to project
	HasApplied(seekerID, projectID string) (bool, error)

	// UpdateStatus updates application status
	UpdateStatus(id, status string) error

	// CountByProject counts applications for a project
	CountByProject(projectID string) (int64, error)

	// CountByProjectAndStatus counts applications by project and status
	CountByProjectAndStatus(projectID, status string) (int64, error)
}

// ============================================================================
// REPOSITORY IMPLEMENTATION
// ============================================================================

type applicationRepository struct {
	db *gorm.DB
}

// NewApplicationRepository creates a new application repository
func NewApplicationRepository(db *gorm.DB) ApplicationRepository {
	return &applicationRepository{db: db}
}

// ============================================================================
// CRUD OPERATIONS
// ============================================================================

// Create inserts a new application
func (r *applicationRepository) Create(application *models.Application) error {
	// Check if already applied
	hasApplied, err := r.HasApplied(application.SeekerID, application.ProjectID)
	if err != nil {
		return err
	}
	if hasApplied {
		return ErrAlreadyApplied
	}

	return r.db.Create(application).Error
}

// GetByID retrieves an application by ID with related data
func (r *applicationRepository) GetByID(id string) (*models.Application, error) {
	var application models.Application

	err := r.db.
		Preload("Project").
		Preload("Project.Provider").
		Preload("Seeker").
		Preload("Seeker.Profile").
		First(&application, "id = ?", id).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrApplicationNotFound
		}
		return nil, err
	}

	return &application, nil
}

// Update updates an application
func (r *applicationRepository) Update(application *models.Application) error {
	return r.db.Save(application).Error
}

// Delete removes an application
func (r *applicationRepository) Delete(id string) error {
	result := r.db.Delete(&models.Application{}, "id = ?", id)
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return ErrApplicationNotFound
	}
	return nil
}

// ============================================================================
// LIST OPERATIONS
// ============================================================================

// ListBySeeker retrieves applications for a specific seeker
func (r *applicationRepository) ListBySeeker(seekerID string, page, pageSize int) ([]models.Application, int64, error) {
	var applications []models.Application
	var total int64

	// Get total count
	if err := r.db.Model(&models.Application{}).
		Where("seeker_id = ?", seekerID).
		Count(&total).Error; err != nil {
		return nil, 0, err
	}

	// Calculate offset
	offset := (page - 1) * pageSize

	// Get paginated results
	err := r.db.
		Preload("Project").
		Preload("Project.Provider").
		Preload("Project.Provider.ProviderProfile").
		Where("seeker_id = ?", seekerID).
		Offset(offset).
		Limit(pageSize).
		Order("created_at DESC").
		Find(&applications).Error

	return applications, total, err
}

// ListByProject retrieves applications for a specific project
func (r *applicationRepository) ListByProject(projectID string, page, pageSize int) ([]models.Application, int64, error) {
	var applications []models.Application
	var total int64

	// Get total count
	if err := r.db.Model(&models.Application{}).
		Where("project_id = ?", projectID).
		Count(&total).Error; err != nil {
		return nil, 0, err
	}

	// Calculate offset
	offset := (page - 1) * pageSize

	// Get paginated results
	err := r.db.
		Preload("Seeker").
		Preload("Seeker.Profile").
		Where("project_id = ?", projectID).
		Offset(offset).
		Limit(pageSize).
		Order("created_at DESC").
		Find(&applications).Error

	return applications, total, err
}

// ============================================================================
// UTILITY OPERATIONS
// ============================================================================

// HasApplied checks if seeker has already applied to project
func (r *applicationRepository) HasApplied(seekerID, projectID string) (bool, error) {
	var count int64
	err := r.db.Model(&models.Application{}).
		Where("seeker_id = ? AND project_id = ?", seekerID, projectID).
		Count(&count).Error
	return count > 0, err
}

// UpdateStatus updates application status
func (r *applicationRepository) UpdateStatus(id, status string) error {
	result := r.db.Model(&models.Application{}).
		Where("id = ?", id).
		Update("status", status)

	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return ErrApplicationNotFound
	}
	return nil
}

// CountByProject counts applications for a project
func (r *applicationRepository) CountByProject(projectID string) (int64, error) {
	var count int64
	err := r.db.Model(&models.Application{}).
		Where("project_id = ?", projectID).
		Count(&count).Error
	return count, err
}

// CountByProjectAndStatus counts applications by project and status
func (r *applicationRepository) CountByProjectAndStatus(projectID, status string) (int64, error) {
	var count int64
	err := r.db.Model(&models.Application{}).
		Where("project_id = ? AND status = ?", projectID, status).
		Count(&count).Error
	return count, err
}
