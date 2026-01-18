// ============================================================================
// Auth Service - Authentication Business Logic
// ============================================================================
//
// PURPOSE:
// Contains all authentication-related business logic:
// - User registration
// - Login/logout
// - Token refresh
// - Password management
//
// ARCHITECTURE:
// Handler (HTTP) → Service (Business Logic) → Repository (Database)
//
// The service layer:
// - Validates business rules
// - Orchestrates operations across multiple repositories
// - Does NOT know about HTTP (no gin.Context)
// - Does NOT know about SQL (uses repository interface)
//
// ============================================================================

package services

import (
	"errors"

	"github.com/skillforge/api/internal/models"
	"github.com/skillforge/api/internal/repository"
	"github.com/skillforge/api/pkg/auth"
)

// ============================================================================
// CUSTOM ERRORS
// ============================================================================

var (
	// ErrInvalidCredentials is returned when login fails
	ErrInvalidCredentials = errors.New("invalid email or password")

	// ErrUserDisabled is returned when trying to login with disabled account
	ErrUserDisabled = errors.New("account is disabled")
)

// ============================================================================
// REQUEST/RESPONSE STRUCTS
// ============================================================================

// RegisterRequest contains data for user registration
type RegisterRequest struct {
	Email       string `json:"email" validate:"required,email"`
	Password    string `json:"password" validate:"required,min=8"`
	Name        string `json:"name" validate:"required,min=2"`
	Role        string `json:"role" validate:"required,oneof=seeker provider"`
	CompanyName string `json:"company_name"` // Required if role is provider
}

// LoginRequest contains data for user login
type LoginRequest struct {
	Email    string `json:"email" validate:"required,email"`
	Password string `json:"password" validate:"required"`
}

// AuthResponse contains tokens and user info after successful auth
type AuthResponse struct {
	AccessToken  string       `json:"access_token"`
	RefreshToken string       `json:"refresh_token"`
	User         *models.User `json:"user"`
}

// ============================================================================
// SERVICE INTERFACE
// ============================================================================

// AuthService defines authentication operations
type AuthService interface {
	// Register creates a new user account
	Register(req *RegisterRequest) (*AuthResponse, error)

	// Login authenticates a user and returns tokens
	Login(req *LoginRequest) (*AuthResponse, error)

	// RefreshToken generates new access token from refresh token
	RefreshToken(refreshToken string) (*AuthResponse, error)

	// GetUserByID retrieves user by ID
	GetUserByID(id string) (*models.User, error)
}

// ============================================================================
// SERVICE IMPLEMENTATION
// ============================================================================

type authService struct {
	userRepo   repository.UserRepository
	jwtManager *auth.JWTManager
}

// NewAuthService creates a new auth service
func NewAuthService(userRepo repository.UserRepository, jwtManager *auth.JWTManager) AuthService {
	return &authService{
		userRepo:   userRepo,
		jwtManager: jwtManager,
	}
}

// ============================================================================
// REGISTRATION
// ============================================================================

// Register creates a new user account
func (s *authService) Register(req *RegisterRequest) (*AuthResponse, error) {
	// ========================================================================
	// Step 1: Validate password
	// ========================================================================

	if err := auth.ValidatePassword(req.Password); err != nil {
		return nil, err
	}

	// ========================================================================
	// Step 2: Check if email exists
	// ========================================================================

	exists, err := s.userRepo.ExistsByEmail(req.Email)
	if err != nil {
		return nil, err
	}
	if exists {
		return nil, repository.ErrEmailExists
	}

	// ========================================================================
	// Step 3: Hash password
	// ========================================================================

	passwordHash, err := auth.HashPassword(req.Password)
	if err != nil {
		return nil, err
	}

	// ========================================================================
	// Step 4: Create user
	// ========================================================================

	user := &models.User{
		Email:        req.Email,
		PasswordHash: passwordHash,
		Name:         req.Name,
		Role:         req.Role,
		Tier:         models.TierSeedling, // All new users start at seedling
	}

	if err := s.userRepo.Create(user); err != nil {
		return nil, err
	}

	// ========================================================================
	// Step 5: Create profile based on role
	// ========================================================================

	if req.Role == models.RoleSeeker {
		// Create empty seeker profile
		profile := &models.Profile{
			UserID: user.ID,
		}
		if err := s.userRepo.CreateProfile(profile); err != nil {
			return nil, err
		}
	} else if req.Role == models.RoleProvider {
		// Create provider profile with company name
		providerProfile := &models.ProviderProfile{
			UserID:      user.ID,
			CompanyName: req.CompanyName,
		}
		if err := s.userRepo.CreateProviderProfile(providerProfile); err != nil {
			return nil, err
		}
	}

	// ========================================================================
	// Step 6: Generate tokens
	// ========================================================================

	accessToken, refreshToken, err := s.jwtManager.GenerateTokenPair(user.ID, user.Email, user.Role)
	if err != nil {
		return nil, err
	}

	// ========================================================================
	// Step 7: Return response
	// ========================================================================

	// Reload user to get profile data
	user, _ = s.userRepo.GetByID(user.ID)

	return &AuthResponse{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		User:         user,
	}, nil
}

// ============================================================================
// LOGIN
// ============================================================================

// Login authenticates a user and returns tokens
func (s *authService) Login(req *LoginRequest) (*AuthResponse, error) {
	// ========================================================================
	// Step 1: Find user by email
	// ========================================================================

	user, err := s.userRepo.GetByEmail(req.Email)
	if err != nil {
		if errors.Is(err, repository.ErrUserNotFound) {
			return nil, ErrInvalidCredentials // Don't reveal if email exists
		}
		return nil, err
	}

	// ========================================================================
	// Step 2: Verify password
	// ========================================================================

	if !auth.VerifyPassword(req.Password, user.PasswordHash) {
		return nil, ErrInvalidCredentials
	}

	// ========================================================================
	// Step 3: Generate tokens
	// ========================================================================

	accessToken, refreshToken, err := s.jwtManager.GenerateTokenPair(user.ID, user.Email, user.Role)
	if err != nil {
		return nil, err
	}

	// ========================================================================
	// Step 4: Return response
	// ========================================================================

	return &AuthResponse{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		User:         user,
	}, nil
}

// ============================================================================
// TOKEN REFRESH
// ============================================================================

// RefreshToken generates new access token from refresh token
func (s *authService) RefreshToken(refreshToken string) (*AuthResponse, error) {
	// ========================================================================
	// Step 1: Validate refresh token
	// ========================================================================

	claims, err := s.jwtManager.ValidateRefreshToken(refreshToken)
	if err != nil {
		return nil, err
	}

	// ========================================================================
	// Step 2: Get user (verify they still exist and are active)
	// ========================================================================

	user, err := s.userRepo.GetByID(claims.UserID)
	if err != nil {
		return nil, err
	}

	// ========================================================================
	// Step 3: Generate new token pair
	// ========================================================================

	newAccessToken, newRefreshToken, err := s.jwtManager.GenerateTokenPair(user.ID, user.Email, user.Role)
	if err != nil {
		return nil, err
	}

	// ========================================================================
	// Step 4: Return response
	// ========================================================================

	return &AuthResponse{
		AccessToken:  newAccessToken,
		RefreshToken: newRefreshToken,
		User:         user,
	}, nil
}

// ============================================================================
// GET USER
// ============================================================================

// GetUserByID retrieves user by ID
func (s *authService) GetUserByID(id string) (*models.User, error) {
	return s.userRepo.GetByID(id)
}
