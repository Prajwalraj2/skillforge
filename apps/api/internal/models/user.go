// ============================================================================
// Package models - Database Models (GORM Entities)
// ============================================================================
//
// PURPOSE:
// This package defines all database models (tables) using GORM.
// Each struct here represents a table in PostgreSQL.
//
// WHY MODELS ARE NECESSARY:
// 1. Define the structure of your data
// 2. GORM uses these to create/migrate database tables
// 3. Type-safe database operations
// 4. Relationships between tables (foreign keys)
//
// GORM TAGS EXPLAINED:
// - `gorm:"primaryKey"` - This field is the primary key
// - `gorm:"unique"` - This field must be unique across all rows
// - `gorm:"not null"` - This field cannot be NULL
// - `gorm:"default:value"` - Default value if not provided
// - `gorm:"index"` - Create an index for faster queries
// - `gorm:"type:varchar(50)"` - Specify exact SQL type
// - `gorm:"foreignKey:FieldName"` - Define foreign key relationship
//
// JSON TAGS EXPLAINED:
// - `json:"fieldName"` - Field name in JSON responses
// - `json:"-"` - Never include in JSON (for passwords, etc.)
// - `json:"field,omitempty"` - Omit if empty/zero value
//
// ============================================================================

package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// ============================================================================
// USER MODEL
// ============================================================================
// The User model is the core entity - every person using the platform.
// Users can be either "seekers" (looking for experience) or "providers"
// (companies/individuals offering projects).
//
// TABLE NAME: users
// ============================================================================

type User struct {
	// ID is a UUID (Universally Unique Identifier)
	// Better than auto-increment integers because:
	// - Can be generated client-side
	// - No sequential guessing attacks
	// - Works across distributed systems
	ID string `gorm:"type:uuid;primaryKey" json:"id"`

	// Email is unique - used for login and notifications
	// Index for fast lookups during authentication
	Email string `gorm:"uniqueIndex;not null" json:"email"`

	// PasswordHash stores the bcrypt hash, NEVER the plain password
	// json:"-" means this field is NEVER sent to the client
	PasswordHash string `gorm:"not null" json:"-"`

	// Name is the display name
	Name string `gorm:"not null" json:"name"`

	// Role determines what the user can do:
	// - "seeker": Looking for experience, can apply to projects
	// - "provider": Posting projects, can review applications
	// - "admin": Platform administrators
	Role string `gorm:"type:varchar(20);default:'seeker';index" json:"role"`

	// Tier represents the seeker's trust level (only for seekers):
	// - "seedling": New user, access to micro-tasks only
	// - "growing": Completed some work, access to short projects
	// - "established": Trusted user, access to all projects
	// - "star": Top performer, premium access
	Tier string `gorm:"type:varchar(20);default:'seedling'" json:"tier"`

	// EmailVerified is true once user clicks verification link
	EmailVerified bool `gorm:"default:false" json:"email_verified"`

	// Avatar URL for profile picture
	Avatar string `json:"avatar,omitempty"`

	// Timestamps - GORM automatically manages these
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `gorm:"index" json:"-"` // Soft delete - never actually remove data

	// ========================================================================
	// RELATIONSHIPS
	// ========================================================================
	// These define how User connects to other tables

	// One-to-One: Each seeker has one profile
	Profile *Profile `gorm:"foreignKey:UserID" json:"profile,omitempty"`

	// One-to-One: Each provider has one provider profile
	ProviderProfile *ProviderProfile `gorm:"foreignKey:UserID" json:"provider_profile,omitempty"`

	// One-to-Many: A provider can create many projects
	Projects []Project `gorm:"foreignKey:ProviderID" json:"projects,omitempty"`

	// One-to-Many: A seeker can submit many applications
	Applications []Application `gorm:"foreignKey:SeekerID" json:"applications,omitempty"`
}

// BeforeCreate is a GORM hook that runs before inserting a new record.
// We use it to generate a UUID if one isn't provided.
func (u *User) BeforeCreate(tx *gorm.DB) error {
	if u.ID == "" {
		u.ID = uuid.New().String()
	}
	return nil
}

// TableName specifies the table name for this model.
// By default, GORM would use "users" (plural), but we can customize it.
func (User) TableName() string {
	return "users"
}

// ============================================================================
// ROLE CONSTANTS
// ============================================================================
// Using constants prevents typos and makes refactoring easier

const (
	RoleSeeker   = "seeker"
	RoleProvider = "provider"
	RoleAdmin    = "admin"
)

// ============================================================================
// TIER CONSTANTS
// ============================================================================

const (
	TierSeedling    = "seedling"    // New user
	TierGrowing     = "growing"     // Some completed work
	TierEstablished = "established" // Trusted user
	TierStar        = "star"        // Top performer
)

// IsSeeker returns true if user is a seeker
func (u *User) IsSeeker() bool {
	return u.Role == RoleSeeker
}

// IsProvider returns true if user is a provider
func (u *User) IsProvider() bool {
	return u.Role == RoleProvider
}

// IsAdmin returns true if user is an admin
func (u *User) IsAdmin() bool {
	return u.Role == RoleAdmin
}
