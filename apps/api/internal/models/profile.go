// ============================================================================
// Profile Model - Seeker Profile Information
// ============================================================================
//
// PURPOSE:
// Stores additional information for users who are "seekers" (looking for
// experience). This includes their bio, skills, portfolio links, and
// verification status.
//
// WHY SEPARATE FROM USER?
// 1. Not all users need a profile (providers have ProviderProfile instead)
// 2. Keeps the User table lean and fast
// 3. Profile data is loaded only when needed (lazy loading)
// 4. Different data retention/privacy rules can apply
//
// TABLE NAME: profiles
// ============================================================================

package models

import (
	"time"

	"github.com/google/uuid"
	"github.com/lib/pq"
	"gorm.io/gorm"
)

type Profile struct {
	// Primary key - UUID for consistency
	ID string `gorm:"type:uuid;primaryKey" json:"id"`

	// Foreign key to User table
	// uniqueIndex ensures one profile per user
	UserID string `gorm:"type:uuid;uniqueIndex;not null" json:"user_id"`

	// ========================================================================
	// BASIC INFORMATION
	// ========================================================================

	// Headline - A short tagline (e.g., "Full Stack Developer | React Enthusiast")
	Headline string `gorm:"type:varchar(200)" json:"headline,omitempty"`

	// Bio - Longer description about the person
	Bio string `gorm:"type:text" json:"bio,omitempty"`

	// Location - Where they're based (e.g., "Mumbai, India")
	Location string `gorm:"type:varchar(100)" json:"location,omitempty"`

	// ========================================================================
	// EXTERNAL LINKS
	// ========================================================================

	// LinkedIn profile URL
	LinkedInURL string `json:"linkedin_url,omitempty"`

	// GitHub profile URL - important for developers
	GitHubURL string `json:"github_url,omitempty"`

	// Personal portfolio/website URL
	PortfolioURL string `json:"portfolio_url,omitempty"`

	// Resume/CV file URL (stored in S3/R2)
	ResumeURL string `json:"resume_url,omitempty"`

	// ========================================================================
	// SKILLS
	// ========================================================================
	// Stored as a PostgreSQL array for efficient querying
	// Example: ["React", "Node.js", "PostgreSQL", "Docker"]

	Skills pq.StringArray `gorm:"type:text[]" json:"skills,omitempty"`

	// ========================================================================
	// VERIFICATION STATUS
	// ========================================================================
	// These flags indicate what has been verified about the user

	// GitHubVerified - We've confirmed they own this GitHub account
	GitHubVerified bool `gorm:"default:false" json:"github_verified"`

	// PhoneVerified - Phone number verified via OTP
	PhoneVerified bool `gorm:"default:false" json:"phone_verified"`

	// EntryChallengeCompleted - They've passed the initial skill test
	EntryChallengeCompleted bool `gorm:"default:false" json:"entry_challenge_completed"`

	// EntryChallengeScore - Score from the entry challenge (0-100)
	EntryChallengeScore *float64 `json:"entry_challenge_score,omitempty"`

	// ========================================================================
	// PLATFORM SCORES
	// ========================================================================
	// These scores are calculated by the platform based on user activity

	// HonestyScore - How closely their self-assessment matches reality (0-100)
	// High score = they accurately rate their own skills
	HonestyScore float64 `gorm:"default:0" json:"honesty_score"`

	// LearningVelocity - How fast they pick up new skills (0-100)
	// Calculated from project performance over time
	LearningVelocity float64 `gorm:"default:0" json:"learning_velocity"`

	// ========================================================================
	// STATISTICS
	// ========================================================================

	// ProjectsCompleted - Number of projects successfully finished
	ProjectsCompleted int `gorm:"default:0" json:"projects_completed"`

	// AverageRating - Average rating from providers (1-5)
	AverageRating float64 `gorm:"default:0" json:"average_rating"`

	// TotalReviews - Number of reviews received
	TotalReviews int `gorm:"default:0" json:"total_reviews"`

	// ========================================================================
	// TIMESTAMPS
	// ========================================================================

	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// BeforeCreate generates UUID before inserting
func (p *Profile) BeforeCreate(tx *gorm.DB) error {
	if p.ID == "" {
		p.ID = uuid.New().String()
	}
	return nil
}

// TableName specifies the database table name
func (Profile) TableName() string {
	return "profiles"
}
