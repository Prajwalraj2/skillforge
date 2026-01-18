// ============================================================================
// User Service - User Management Business Logic
// ============================================================================
//
// PURPOSE:
// Contains user-related business logic:
// - Profile management
// - User listing (admin)
// - Role/tier updates (admin)
//
// ============================================================================

package services

import (
	"github.com/skillforge/api/internal/models"
	"github.com/skillforge/api/internal/repository"
)

// ============================================================================
// REQUEST STRUCTS
// ============================================================================

// UpdateProfileRequest contains data for updating seeker profile
type UpdateProfileRequest struct {
	Headline     string   `json:"headline"`
	Bio          string   `json:"bio"`
	Location     string   `json:"location"`
	LinkedInURL  string   `json:"linkedin_url"`
	GitHubURL    string   `json:"github_url"`
	PortfolioURL string   `json:"portfolio_url"`
	Skills       []string `json:"skills"`
}

// UpdateProviderProfileRequest contains data for updating provider profile
type UpdateProviderProfileRequest struct {
	CompanyName    string `json:"company_name" validate:"required"`
	CompanyWebsite string `json:"company_website"`
	Description    string `json:"description"`
	Industry       string `json:"industry"`
	CompanySize    string `json:"company_size"`
}

// ============================================================================
// SERVICE INTERFACE
// ============================================================================

// UserService defines user management operations
type UserService interface {
	// GetByID retrieves user by ID
	GetByID(id string) (*models.User, error)

	// GetPublicProfile retrieves public profile info
	GetPublicProfile(id string) (*models.User, error)

	// UpdateProfile updates seeker profile
	UpdateProfile(userID string, req *UpdateProfileRequest) (*models.Profile, error)

	// UpdateProviderProfile updates provider profile
	UpdateProviderProfile(userID string, req *UpdateProviderProfileRequest) (*models.ProviderProfile, error)

	// UpdateAvatar updates user avatar
	UpdateAvatar(userID string, avatarURL string) error

	// List retrieves users with pagination (admin)
	List(page, pageSize int) ([]models.User, int64, error)

	// UpdateRole updates user role (admin)
	UpdateRole(userID string, role string) error

	// UpdateTier updates seeker tier (admin)
	UpdateTier(userID string, tier string) error
}

// ============================================================================
// SERVICE IMPLEMENTATION
// ============================================================================

type userService struct {
	userRepo repository.UserRepository
}

// NewUserService creates a new user service
func NewUserService(userRepo repository.UserRepository) UserService {
	return &userService{userRepo: userRepo}
}

// ============================================================================
// PROFILE OPERATIONS
// ============================================================================

// GetByID retrieves user by ID
func (s *userService) GetByID(id string) (*models.User, error) {
	return s.userRepo.GetByID(id)
}

// GetPublicProfile retrieves public profile info
// Filters out sensitive information
func (s *userService) GetPublicProfile(id string) (*models.User, error) {
	user, err := s.userRepo.GetByID(id)
	if err != nil {
		return nil, err
	}

	// Clear sensitive data
	user.Email = "" // Don't expose email publicly

	return user, nil
}

// UpdateProfile updates seeker profile
func (s *userService) UpdateProfile(userID string, req *UpdateProfileRequest) (*models.Profile, error) {
	// Get existing profile
	profile, err := s.userRepo.GetProfileByUserID(userID)
	if err != nil {
		return nil, err
	}

	// If no profile exists, create one
	if profile == nil {
		profile = &models.Profile{
			UserID: userID,
		}
	}

	// Update fields
	profile.Headline = req.Headline
	profile.Bio = req.Bio
	profile.Location = req.Location
	profile.LinkedInURL = req.LinkedInURL
	profile.GitHubURL = req.GitHubURL
	profile.PortfolioURL = req.PortfolioURL
	profile.Skills = req.Skills

	// Save
	if profile.ID == "" {
		if err := s.userRepo.CreateProfile(profile); err != nil {
			return nil, err
		}
	} else {
		if err := s.userRepo.UpdateProfile(profile); err != nil {
			return nil, err
		}
	}

	return profile, nil
}

// UpdateProviderProfile updates provider profile
func (s *userService) UpdateProviderProfile(userID string, req *UpdateProviderProfileRequest) (*models.ProviderProfile, error) {
	// Get existing profile
	profile, err := s.userRepo.GetProviderProfileByUserID(userID)
	if err != nil {
		return nil, err
	}

	// If no profile exists, create one
	if profile == nil {
		profile = &models.ProviderProfile{
			UserID: userID,
		}
	}

	// Update fields
	profile.CompanyName = req.CompanyName
	profile.CompanyWebsite = req.CompanyWebsite
	profile.Description = req.Description
	profile.Industry = req.Industry
	profile.CompanySize = req.CompanySize

	// Save
	if profile.ID == "" {
		if err := s.userRepo.CreateProviderProfile(profile); err != nil {
			return nil, err
		}
	} else {
		if err := s.userRepo.UpdateProviderProfile(profile); err != nil {
			return nil, err
		}
	}

	return profile, nil
}

// UpdateAvatar updates user avatar
func (s *userService) UpdateAvatar(userID string, avatarURL string) error {
	user, err := s.userRepo.GetByID(userID)
	if err != nil {
		return err
	}

	user.Avatar = avatarURL
	return s.userRepo.Update(user)
}

// ============================================================================
// ADMIN OPERATIONS
// ============================================================================

// List retrieves users with pagination
func (s *userService) List(page, pageSize int) ([]models.User, int64, error) {
	return s.userRepo.List(page, pageSize)
}

// UpdateRole updates user role
func (s *userService) UpdateRole(userID string, role string) error {
	user, err := s.userRepo.GetByID(userID)
	if err != nil {
		return err
	}

	user.Role = role
	return s.userRepo.Update(user)
}

// UpdateTier updates seeker tier
func (s *userService) UpdateTier(userID string, tier string) error {
	user, err := s.userRepo.GetByID(userID)
	if err != nil {
		return err
	}

	user.Tier = tier
	return s.userRepo.Update(user)
}

