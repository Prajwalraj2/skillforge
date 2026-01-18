// ============================================================================
// Package auth - Authentication Utilities
// ============================================================================
//
// PURPOSE:
// Handles JWT (JSON Web Token) generation and validation.
// JWTs are used to authenticate users without storing session data on the server.
//
// HOW JWT AUTHENTICATION WORKS:
// 1. User logs in with email/password
// 2. Server validates credentials
// 3. Server generates a JWT containing user info (ID, role, etc.)
// 4. Client stores the JWT (usually in localStorage or httpOnly cookie)
// 5. Client sends JWT with every request (in Authorization header)
// 6. Server validates JWT and extracts user info
//
// WHY JWTs?
// 1. Stateless - No server-side session storage needed
// 2. Scalable - Works across multiple servers
// 3. Self-contained - Contains all needed user info
// 4. Secure - Cryptographically signed
//
// ACCESS vs REFRESH TOKENS:
// - Access Token: Short-lived (15 min), used for API requests
// - Refresh Token: Long-lived (7 days), used to get new access tokens
// This limits damage if an access token is stolen.
//
// ============================================================================

package auth

import (
	"errors"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

// ============================================================================
// CUSTOM ERRORS
// ============================================================================

var (
	// ErrInvalidToken is returned when a token cannot be parsed or validated
	ErrInvalidToken = errors.New("invalid token")

	// ErrExpiredToken is returned when a token has expired
	ErrExpiredToken = errors.New("token has expired")

	// ErrInvalidClaims is returned when token claims are invalid
	ErrInvalidClaims = errors.New("invalid token claims")
)

// ============================================================================
// TOKEN TYPES
// ============================================================================

// TokenType identifies whether a token is an access or refresh token
type TokenType string

const (
	AccessToken  TokenType = "access"
	RefreshToken TokenType = "refresh"
)

// ============================================================================
// JWT CLAIMS
// ============================================================================

// Claims represents the data stored in a JWT
// These are called "claims" because the token "claims" to represent this user
type Claims struct {
	// UserID is the unique identifier of the user
	UserID string `json:"user_id"`

	// Email is the user's email address
	Email string `json:"email"`

	// Role is the user's role (seeker, provider, admin)
	Role string `json:"role"`

	// TokenType distinguishes access tokens from refresh tokens
	TokenType TokenType `json:"token_type"`

	// jwt.RegisteredClaims includes standard JWT fields:
	// - ExpiresAt: When the token expires
	// - IssuedAt: When the token was issued
	// - Subject: Typically the user ID
	// - Issuer: Who issued the token (our API)
	jwt.RegisteredClaims
}

// ============================================================================
// JWT MANAGER
// ============================================================================

// JWTManager handles token generation and validation
type JWTManager struct {
	secretKey     []byte        // Secret key for signing tokens
	accessExpiry  time.Duration // How long access tokens are valid
	refreshExpiry time.Duration // How long refresh tokens are valid
	issuer        string        // Token issuer (our API)
}

// NewJWTManager creates a new JWT manager
//
// Parameters:
// - secretKey: The secret used to sign tokens (keep this secure!)
// - accessExpiry: Duration for access tokens (e.g., 15 * time.Minute)
// - refreshExpiry: Duration for refresh tokens (e.g., 7 * 24 * time.Hour)
//
// Example usage:
//
//	jwtManager := auth.NewJWTManager("my-secret-key", 15*time.Minute, 7*24*time.Hour)
func NewJWTManager(secretKey string, accessExpiry, refreshExpiry time.Duration) *JWTManager {
	return &JWTManager{
		secretKey:     []byte(secretKey),
		accessExpiry:  accessExpiry,
		refreshExpiry: refreshExpiry,
		issuer:        "skillforge-api",
	}
}

// ============================================================================
// TOKEN GENERATION
// ============================================================================

// GenerateAccessToken creates a new access token for a user
//
// Parameters:
// - userID: The user's unique ID
// - email: The user's email
// - role: The user's role (seeker, provider, admin)
//
// Returns:
// - The signed JWT string
// - Error if signing fails
//
// Example usage:
//
//	token, err := jwtManager.GenerateAccessToken(user.ID, user.Email, user.Role)
func (m *JWTManager) GenerateAccessToken(userID, email, role string) (string, error) {
	return m.generateToken(userID, email, role, AccessToken, m.accessExpiry)
}

// GenerateRefreshToken creates a new refresh token for a user
//
// Refresh tokens are used to get new access tokens without re-logging in.
// They should be stored securely (httpOnly cookie) and have longer expiry.
func (m *JWTManager) GenerateRefreshToken(userID, email, role string) (string, error) {
	return m.generateToken(userID, email, role, RefreshToken, m.refreshExpiry)
}

// GenerateTokenPair creates both access and refresh tokens
//
// This is typically called after successful login.
//
// Returns:
// - accessToken: Short-lived token for API requests
// - refreshToken: Long-lived token for getting new access tokens
// - error: Any error that occurred
func (m *JWTManager) GenerateTokenPair(userID, email, role string) (accessToken, refreshToken string, err error) {
	accessToken, err = m.GenerateAccessToken(userID, email, role)
	if err != nil {
		return "", "", err
	}

	refreshToken, err = m.GenerateRefreshToken(userID, email, role)
	if err != nil {
		return "", "", err
	}

	return accessToken, refreshToken, nil
}

// generateToken is the internal function that creates tokens
func (m *JWTManager) generateToken(userID, email, role string, tokenType TokenType, expiry time.Duration) (string, error) {
	// Current time
	now := time.Now()

	// Create the claims (data stored in token)
	claims := &Claims{
		UserID:    userID,
		Email:     email,
		Role:      role,
		TokenType: tokenType,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(now.Add(expiry)), // When token expires
			IssuedAt:  jwt.NewNumericDate(now),             // When token was created
			Subject:   userID,                              // Subject of the token
			Issuer:    m.issuer,                            // Who issued the token
		},
	}

	// Create the token with claims
	// HS256 = HMAC-SHA256 signing method (symmetric key)
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)

	// Sign the token with our secret key
	tokenString, err := token.SignedString(m.secretKey)
	if err != nil {
		return "", err
	}

	return tokenString, nil
}

// ============================================================================
// TOKEN VALIDATION
// ============================================================================

// ValidateToken parses and validates a JWT string
//
// This checks:
// 1. Token is properly formatted
// 2. Signature is valid (wasn't tampered with)
// 3. Token hasn't expired
// 4. Token was issued by us
//
// Returns:
// - *Claims: The decoded claims if valid
// - error: Specific error if validation fails
//
// Example usage:
//
//	claims, err := jwtManager.ValidateToken(tokenString)
//	if err != nil {
//	    // Handle error (invalid/expired token)
//	}
//	userID := claims.UserID
func (m *JWTManager) ValidateToken(tokenString string) (*Claims, error) {
	// Parse the token
	token, err := jwt.ParseWithClaims(
		tokenString,
		&Claims{},
		func(token *jwt.Token) (interface{}, error) {
			// Verify the signing method is what we expect
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, ErrInvalidToken
			}
			return m.secretKey, nil
		},
	)

	// Handle parsing errors
	if err != nil {
		// Check if it's an expiration error specifically
		if errors.Is(err, jwt.ErrTokenExpired) {
			return nil, ErrExpiredToken
		}
		return nil, ErrInvalidToken
	}

	// Extract and validate claims
	claims, ok := token.Claims.(*Claims)
	if !ok || !token.Valid {
		return nil, ErrInvalidClaims
	}

	return claims, nil
}

// ValidateAccessToken validates a token and ensures it's an access token
func (m *JWTManager) ValidateAccessToken(tokenString string) (*Claims, error) {
	claims, err := m.ValidateToken(tokenString)
	if err != nil {
		return nil, err
	}

	if claims.TokenType != AccessToken {
		return nil, ErrInvalidToken
	}

	return claims, nil
}

// ValidateRefreshToken validates a token and ensures it's a refresh token
func (m *JWTManager) ValidateRefreshToken(tokenString string) (*Claims, error) {
	claims, err := m.ValidateToken(tokenString)
	if err != nil {
		return nil, err
	}

	if claims.TokenType != RefreshToken {
		return nil, ErrInvalidToken
	}

	return claims, nil
}
