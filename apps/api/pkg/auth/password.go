// ============================================================================
// Password Hashing Utilities
// ============================================================================
//
// PURPOSE:
// Provides secure password hashing and verification using bcrypt.
//
// WHY BCRYPT?
// 1. Designed specifically for password hashing
// 2. Intentionally slow (prevents brute force attacks)
// 3. Includes salt automatically (prevents rainbow table attacks)
// 4. Adjustable cost factor (can increase as computers get faster)
// 5. Battle-tested and widely used
//
// NEVER STORE PLAIN TEXT PASSWORDS!
// Always hash passwords before storing in database.
//
// HOW BCRYPT WORKS:
// 1. Generates a random salt
// 2. Combines salt with password
// 3. Runs through hashing algorithm multiple times (cost factor)
// 4. Produces a hash that includes the salt
//
// The hash looks like: $2a$10$N9qo8uLOickgx2ZMRZoMy...
// - $2a$ = bcrypt algorithm version
// - $10$ = cost factor (2^10 = 1024 iterations)
// - Next 22 chars = salt
// - Rest = actual hash
//
// ============================================================================

package auth

import (
	"errors"

	"golang.org/x/crypto/bcrypt"
)

// ============================================================================
// CONFIGURATION
// ============================================================================

// DefaultCost is the bcrypt cost factor
// Higher = more secure but slower
// 10-12 is recommended for most applications
// Each increment doubles the time required
const DefaultCost = 10

// ============================================================================
// CUSTOM ERRORS
// ============================================================================

var (
	// ErrPasswordTooShort is returned when password doesn't meet minimum length
	ErrPasswordTooShort = errors.New("password must be at least 8 characters")

	// ErrPasswordTooLong is returned when password exceeds bcrypt's limit
	// Bcrypt has a maximum input length of 72 bytes
	ErrPasswordTooLong = errors.New("password must be less than 72 characters")

	// ErrPasswordMismatch is returned when password verification fails
	ErrPasswordMismatch = errors.New("password does not match")
)

// ============================================================================
// PASSWORD HASHING
// ============================================================================

// HashPassword creates a bcrypt hash of the password
//
// Parameters:
// - password: The plain text password to hash
//
// Returns:
// - The bcrypt hash as a string (safe to store in database)
// - Error if password is invalid or hashing fails
//
// Example usage:
//
//	hash, err := auth.HashPassword("mypassword123")
//	if err != nil {
//	    // Handle error
//	}
//	user.PasswordHash = hash // Store in database
func HashPassword(password string) (string, error) {
	// Validate password length
	if len(password) < 8 {
		return "", ErrPasswordTooShort
	}

	if len(password) > 72 {
		return "", ErrPasswordTooLong
	}

	// Generate hash
	// bcrypt automatically generates a random salt
	hashedBytes, err := bcrypt.GenerateFromPassword([]byte(password), DefaultCost)
	if err != nil {
		return "", err
	}

	return string(hashedBytes), nil
}

// ============================================================================
// PASSWORD VERIFICATION
// ============================================================================

// VerifyPassword checks if a password matches its hash
//
// Parameters:
// - password: The plain text password to check
// - hash: The bcrypt hash to compare against (from database)
//
// Returns:
// - true if password matches, false otherwise
//
// Example usage:
//
//	if auth.VerifyPassword("mypassword123", user.PasswordHash) {
//	    // Password is correct, proceed with login
//	} else {
//	    // Wrong password
//	}
func VerifyPassword(password, hash string) bool {
	err := bcrypt.CompareHashAndPassword([]byte(hash), []byte(password))
	return err == nil
}

// CheckPassword is like VerifyPassword but returns an error
//
// # Useful when you want to handle the error explicitly
//
// Returns:
// - nil if password matches
// - ErrPasswordMismatch if password doesn't match
// - Other error if comparison fails
func CheckPassword(password, hash string) error {
	err := bcrypt.CompareHashAndPassword([]byte(hash), []byte(password))
	if err != nil {
		if errors.Is(err, bcrypt.ErrMismatchedHashAndPassword) {
			return ErrPasswordMismatch
		}
		return err
	}
	return nil
}

// ============================================================================
// PASSWORD VALIDATION
// ============================================================================

// ValidatePassword checks if a password meets security requirements
//
// Requirements:
// - At least 8 characters
// - No more than 72 characters (bcrypt limit)
//
// You can extend this to check for:
// - At least one uppercase letter
// - At least one lowercase letter
// - At least one number
// - At least one special character
//
// Returns:
// - nil if password is valid
// - Error describing what's wrong
func ValidatePassword(password string) error {
	if len(password) < 8 {
		return ErrPasswordTooShort
	}

	if len(password) > 72 {
		return ErrPasswordTooLong
	}

	// Add more validation rules here if needed:
	// - Check for uppercase: regexp.MustCompile(`[A-Z]`).MatchString(password)
	// - Check for number: regexp.MustCompile(`[0-9]`).MatchString(password)
	// - Check for special char: regexp.MustCompile(`[!@#$%^&*]`).MatchString(password)

	return nil
}
