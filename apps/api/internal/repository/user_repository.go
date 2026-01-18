// ============================================================================
// User Repository - Database Access Layer for Users
// ============================================================================
//
// PURPOSE:
// The repository pattern separates database logic from business logic.
// This file contains ALL database operations related to users.
//
// WHY USE REPOSITORY PATTERN?
// 1. Separation of concerns - handlers don't know about SQL
// 2. Testability - can mock the repository in tests
// 3. Flexibility - can switch databases without changing services
// 4. Single responsibility - only deals with data access
//
// ARCHITECTURE:
// Handler → Service → Repository → Database
//
// The repository:
// - Receives domain objects
// - Converts to/from database models
// - Executes database operations
// - Returns domain objects or errors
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
	// ErrUserNotFound is returned when a user doesn't exist
	ErrUserNotFound = errors.New("user not found")

	// ErrEmailExists is returned when trying to create user with existing email
	ErrEmailExists = errors.New("email already exists")
)

// ============================================================================
// REPOSITORY INTERFACE
// ============================================================================

// UserRepository defines the interface for user database operations
//
// Using an interface allows:
// 1. Easy mocking in tests
// 2. Swapping implementations (e.g., cache layer)
// 3. Clear contract of what operations are available
type UserRepository interface {
	// Create inserts a new user
	Create(user *models.User) error

	// GetByID retrieves a user by their ID
	GetByID(id string) (*models.User, error)

	// GetByEmail retrieves a user by their email
	GetByEmail(email string) (*models.User, error)

	// Update updates an existing user
	Update(user *models.User) error

	// Delete soft-deletes a user
	Delete(id string) error

	// ExistsByEmail checks if an email is already registered
	ExistsByEmail(email string) (bool, error)

	// List retrieves users with pagination
	List(page, pageSize int) ([]models.User, int64, error)

	// CreateProfile creates a seeker profile
	CreateProfile(profile *models.Profile) error

	// GetProfileByUserID gets profile by user ID
	GetProfileByUserID(userID string) (*models.Profile, error)

	// UpdateProfile updates a seeker profile
	UpdateProfile(profile *models.Profile) error

	// CreateProviderProfile creates a provider profile
	CreateProviderProfile(profile *models.ProviderProfile) error

	// GetProviderProfileByUserID gets provider profile by user ID
	GetProviderProfileByUserID(userID string) (*models.ProviderProfile, error)

	// UpdateProviderProfile updates a provider profile
	UpdateProviderProfile(profile *models.ProviderProfile) error
}

// ============================================================================
// REPOSITORY IMPLEMENTATION
// ============================================================================

// userRepository implements UserRepository using GORM
type userRepository struct {
	db *gorm.DB
}

// NewUserRepository creates a new user repository
//
// Example usage:
//
//	userRepo := repository.NewUserRepository(db)
func NewUserRepository(db *gorm.DB) UserRepository {
	return &userRepository{db: db}
}

// ============================================================================
// USER OPERATIONS
// ============================================================================

// Create inserts a new user into the database
func (r *userRepository) Create(user *models.User) error {
	// Check if email already exists
	exists, err := r.ExistsByEmail(user.Email)
	if err != nil {
		return err
	}
	if exists {
		return ErrEmailExists
	}

	// Create the user
	return r.db.Create(user).Error
}

// GetByID retrieves a user by ID
func (r *userRepository) GetByID(id string) (*models.User, error) {
	var user models.User

	// Preload related data (profile, provider_profile)
	err := r.db.
		Preload("Profile").
		Preload("ProviderProfile").
		First(&user, "id = ?", id).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}

	return &user, nil
}

// GetByEmail retrieves a user by email (for login)
func (r *userRepository) GetByEmail(email string) (*models.User, error) {
	var user models.User

	err := r.db.
		Preload("Profile").
		Preload("ProviderProfile").
		First(&user, "email = ?", email).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrUserNotFound
		}
		return nil, err
	}

	return &user, nil
}

// Update updates a user's information
func (r *userRepository) Update(user *models.User) error {
	return r.db.Save(user).Error
}

// Delete soft-deletes a user
func (r *userRepository) Delete(id string) error {
	result := r.db.Delete(&models.User{}, "id = ?", id)
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return ErrUserNotFound
	}
	return nil
}

// ExistsByEmail checks if an email is registered
func (r *userRepository) ExistsByEmail(email string) (bool, error) {
	var count int64
	err := r.db.Model(&models.User{}).Where("email = ?", email).Count(&count).Error
	return count > 0, err
}

// List retrieves users with pagination
func (r *userRepository) List(page, pageSize int) ([]models.User, int64, error) {
	var users []models.User
	var total int64

	// Get total count
	if err := r.db.Model(&models.User{}).Count(&total).Error; err != nil {
		return nil, 0, err
	}

	// Calculate offset
	offset := (page - 1) * pageSize

	// Get paginated results
	err := r.db.
		Preload("Profile").
		Preload("ProviderProfile").
		Offset(offset).
		Limit(pageSize).
		Order("created_at DESC").
		Find(&users).Error

	return users, total, err
}

// ============================================================================
// PROFILE OPERATIONS
// ============================================================================

// CreateProfile creates a seeker profile
func (r *userRepository) CreateProfile(profile *models.Profile) error {
	return r.db.Create(profile).Error
}

// GetProfileByUserID gets profile by user ID
func (r *userRepository) GetProfileByUserID(userID string) (*models.Profile, error) {
	var profile models.Profile
	err := r.db.First(&profile, "user_id = ?", userID).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil // No profile exists yet
		}
		return nil, err
	}
	return &profile, nil
}

// UpdateProfile updates a seeker profile
func (r *userRepository) UpdateProfile(profile *models.Profile) error {
	return r.db.Save(profile).Error
}

// ============================================================================
// PROVIDER PROFILE OPERATIONS
// ============================================================================

// CreateProviderProfile creates a provider profile
func (r *userRepository) CreateProviderProfile(profile *models.ProviderProfile) error {
	return r.db.Create(profile).Error
}

// GetProviderProfileByUserID gets provider profile by user ID
func (r *userRepository) GetProviderProfileByUserID(userID string) (*models.ProviderProfile, error) {
	var profile models.ProviderProfile
	err := r.db.First(&profile, "user_id = ?", userID).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &profile, nil
}

// UpdateProviderProfile updates a provider profile
func (r *userRepository) UpdateProviderProfile(profile *models.ProviderProfile) error {
	return r.db.Save(profile).Error
}
