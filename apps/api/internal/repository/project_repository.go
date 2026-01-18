// ============================================================================
// Project Repository - Database Access Layer for Projects
// ============================================================================
//
// PURPOSE:
// Handles all database operations for projects (work opportunities).
// Projects are the core of SkillForge - they're what seekers apply to.
//
// KEY OPERATIONS:
// - CRUD for projects
// - Listing with filters (category, status, tier)
// - Search functionality
// - Status transitions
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
	// ErrProjectNotFound is returned when a project doesn't exist
	ErrProjectNotFound = errors.New("project not found")
)

// ============================================================================
// FILTER STRUCT
// ============================================================================

// ProjectFilter holds filter options for listing projects
type ProjectFilter struct {
	Category    string   // Filter by category
	Status      string   // Filter by status
	MinTier     string   // Filter by minimum tier required
	ProviderID  string   // Filter by provider
	Skills      []string // Filter by required skills
	SearchQuery string   // Text search in title/description
}

// ============================================================================
// REPOSITORY INTERFACE
// ============================================================================

// ProjectRepository defines the interface for project database operations
type ProjectRepository interface {
	// Create inserts a new project
	Create(project *models.Project) error

	// GetByID retrieves a project by ID
	GetByID(id string) (*models.Project, error)

	// Update updates an existing project
	Update(project *models.Project) error

	// Delete soft-deletes a project
	Delete(id string) error

	// List retrieves projects with filters and pagination
	List(filter ProjectFilter, page, pageSize int) ([]models.Project, int64, error)

	// ListByProvider retrieves projects for a specific provider
	ListByProvider(providerID string, page, pageSize int) ([]models.Project, int64, error)

	// UpdateStatus updates only the status field
	UpdateStatus(id, status string) error

	// CountByStatus counts projects by status
	CountByStatus(status string) (int64, error)
}

// ============================================================================
// REPOSITORY IMPLEMENTATION
// ============================================================================

type projectRepository struct {
	db *gorm.DB
}

// NewProjectRepository creates a new project repository
func NewProjectRepository(db *gorm.DB) ProjectRepository {
	return &projectRepository{db: db}
}

// ============================================================================
// CRUD OPERATIONS
// ============================================================================

// Create inserts a new project
func (r *projectRepository) Create(project *models.Project) error {
	return r.db.Create(project).Error
}

// GetByID retrieves a project by ID with provider info
func (r *projectRepository) GetByID(id string) (*models.Project, error) {
	var project models.Project

	err := r.db.
		Preload("Provider").                 // Load provider (user)
		Preload("Provider.ProviderProfile"). // Load provider's company info
		First(&project, "id = ?", id).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrProjectNotFound
		}
		return nil, err
	}

	return &project, nil
}

// Update updates a project
func (r *projectRepository) Update(project *models.Project) error {
	return r.db.Save(project).Error
}

// Delete soft-deletes a project
func (r *projectRepository) Delete(id string) error {
	result := r.db.Delete(&models.Project{}, "id = ?", id)
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return ErrProjectNotFound
	}
	return nil
}

// ============================================================================
// LIST OPERATIONS
// ============================================================================

// List retrieves projects with filters and pagination
func (r *projectRepository) List(filter ProjectFilter, page, pageSize int) ([]models.Project, int64, error) {
	var projects []models.Project
	var total int64

	// Start building query
	query := r.db.Model(&models.Project{})

	// Apply filters
	query = applyProjectFilters(query, filter)

	// Get total count (before pagination)
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	// Calculate offset
	offset := (page - 1) * pageSize

	// Get paginated results with preloaded data
	err := query.
		Preload("Provider").
		Preload("Provider.ProviderProfile").
		Offset(offset).
		Limit(pageSize).
		Order("created_at DESC").
		Find(&projects).Error

	return projects, total, err
}

// ListByProvider retrieves projects for a specific provider
func (r *projectRepository) ListByProvider(providerID string, page, pageSize int) ([]models.Project, int64, error) {
	var projects []models.Project
	var total int64

	// Get total count
	if err := r.db.Model(&models.Project{}).
		Where("provider_id = ?", providerID).
		Count(&total).Error; err != nil {
		return nil, 0, err
	}

	// Calculate offset
	offset := (page - 1) * pageSize

	// Get paginated results
	err := r.db.
		Where("provider_id = ?", providerID).
		Offset(offset).
		Limit(pageSize).
		Order("created_at DESC").
		Find(&projects).Error

	return projects, total, err
}

// UpdateStatus updates only the status field
func (r *projectRepository) UpdateStatus(id, status string) error {
	result := r.db.Model(&models.Project{}).
		Where("id = ?", id).
		Update("status", status)

	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return ErrProjectNotFound
	}
	return nil
}

// CountByStatus counts projects by status
func (r *projectRepository) CountByStatus(status string) (int64, error) {
	var count int64
	err := r.db.Model(&models.Project{}).Where("status = ?", status).Count(&count).Error
	return count, err
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

// applyProjectFilters adds WHERE clauses based on filter options
func applyProjectFilters(query *gorm.DB, filter ProjectFilter) *gorm.DB {
	// Filter by category
	if filter.Category != "" {
		query = query.Where("category = ?", filter.Category)
	}

	// Filter by status
	if filter.Status != "" {
		query = query.Where("status = ?", filter.Status)
	} else {
		// By default, only show open projects to public
		query = query.Where("status = ?", models.ProjectStatusOpen)
	}

	// Filter by minimum tier
	if filter.MinTier != "" {
		query = query.Where("min_tier = ?", filter.MinTier)
	}

	// Filter by provider
	if filter.ProviderID != "" {
		query = query.Where("provider_id = ?", filter.ProviderID)
	}

	// Filter by skills (project must have at least one matching skill)
	if len(filter.Skills) > 0 {
		// PostgreSQL array overlap operator
		query = query.Where("skills && ?", filter.Skills)
	}

	// Text search in title and description
	if filter.SearchQuery != "" {
		searchPattern := "%" + filter.SearchQuery + "%"
		query = query.Where("title ILIKE ? OR description ILIKE ?", searchPattern, searchPattern)
	}

	return query
}
