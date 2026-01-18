// ============================================================================
// Project Model - Work Experience Opportunities
// ============================================================================
//
// PURPOSE:
// This is the CORE of the platform. Projects are the work opportunities that
// providers post and seekers apply to. Each project represents a real-world
// task that will help seekers build their portfolio and gain experience.
//
// LIFECYCLE OF A PROJECT:
// 1. DRAFT - Provider creates project, not yet visible
// 2. PENDING_REVIEW - Submitted for moderation
// 3. APPROVED - Passed moderation, ready to publish
// 4. OPEN - Published and accepting applications
// 5. IN_PROGRESS - Work has started with selected seeker(s)
// 6. COMPLETED - Work finished successfully
// 7. CANCELLED - Project was cancelled
//
// WHY STRICT MODERATION?
// To prevent exploitation! We only allow meaningful learning opportunities,
// not data entry or repetitive tasks.
//
// TABLE NAME: projects
// ============================================================================

package models

import (
	"time"

	"github.com/google/uuid"
	"github.com/lib/pq"
	"gorm.io/gorm"
)

type Project struct {
	// Primary key
	ID string `gorm:"type:uuid;primaryKey" json:"id"`

	// Foreign key to the provider (User with role=provider)
	ProviderID string `gorm:"type:uuid;index;not null" json:"provider_id"`

	// ========================================================================
	// BASIC INFORMATION
	// ========================================================================

	// Title - Clear, descriptive title
	// Example: "Build a React Dashboard for Analytics"
	Title string `gorm:"not null" json:"title"`

	// Description - Detailed description of the project
	// Should include: background, goals, expected outcome
	Description string `gorm:"type:text;not null" json:"description"`

	// Category - What type of work is this?
	// Must be from our allowed categories (no data entry!)
	Category string `gorm:"type:varchar(50);index;not null" json:"category"`

	// Skills - What skills are needed/will be learned
	// Example: ["React", "TypeScript", "REST APIs", "Chart.js"]
	Skills pq.StringArray `gorm:"type:text[]" json:"skills"`

	// ========================================================================
	// TIME COMMITMENT
	// ========================================================================

	// DurationWeeks - How long the project will take (2-8 weeks typical)
	DurationWeeks int `gorm:"not null" json:"duration_weeks"`

	// HoursPerWeek - Expected time commitment per week
	HoursPerWeek int `gorm:"not null" json:"hours_per_week"`

	// ========================================================================
	// LEARNING & DELIVERABLES
	// ========================================================================
	// These are REQUIRED to ensure meaningful learning opportunities

	// Deliverables - What the seeker will produce
	// Example: ["Functional dashboard", "Documentation", "Source code"]
	Deliverables pq.StringArray `gorm:"type:text[]" json:"deliverables"`

	// LearningOutcomes - What the seeker will LEARN
	// Example: ["React hooks & state management", "Data visualization", "API integration"]
	// THIS IS KEY - if a project can't list learning outcomes, it shouldn't be here
	LearningOutcomes pq.StringArray `gorm:"type:text[]" json:"learning_outcomes"`

	// ========================================================================
	// STATUS & VISIBILITY
	// ========================================================================

	// Status - Current state in the lifecycle
	Status string `gorm:"type:varchar(20);default:'draft';index" json:"status"`

	// MinTier - Minimum seeker tier required to apply
	// "seedling" = anyone can apply
	// "growing" = some experience required
	// "established" = trusted seekers only
	MinTier string `gorm:"type:varchar(20);default:'seedling'" json:"min_tier"`

	// IsFeatured - Highlighted on the platform (admin can set)
	IsFeatured bool `gorm:"default:false" json:"is_featured"`

	// ========================================================================
	// MODERATION
	// ========================================================================

	// ModerationNotes - Notes from moderator (internal)
	ModerationNotes string `gorm:"type:text" json:"-"`

	// ModeratedBy - Admin who reviewed this project
	ModeratedBy *string `gorm:"type:uuid" json:"-"`

	// ModeratedAt - When moderation happened
	ModeratedAt *time.Time `json:"-"`

	// ========================================================================
	// TIMESTAMPS
	// ========================================================================

	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
	PublishedAt *time.Time `json:"published_at,omitempty"` // When it went live

	// ========================================================================
	// RELATIONSHIPS
	// ========================================================================

	// Provider - The user who posted this project
	Provider User `gorm:"foreignKey:ProviderID" json:"provider,omitempty"`

	// Applications - All applications for this project
	Applications []Application `gorm:"foreignKey:ProjectID" json:"applications,omitempty"`
}

// BeforeCreate generates UUID
func (p *Project) BeforeCreate(tx *gorm.DB) error {
	if p.ID == "" {
		p.ID = uuid.New().String()
	}
	return nil
}

// TableName specifies the database table name
func (Project) TableName() string {
	return "projects"
}

// ============================================================================
// PROJECT STATUS CONSTANTS
// ============================================================================

const (
	ProjectStatusDraft         = "draft"          // Created but not submitted
	ProjectStatusPendingReview = "pending_review" // Submitted for moderation
	ProjectStatusApproved      = "approved"       // Passed moderation
	ProjectStatusOpen          = "open"           // Accepting applications
	ProjectStatusInProgress    = "in_progress"    // Work started
	ProjectStatusCompleted     = "completed"      // Work finished
	ProjectStatusCancelled     = "cancelled"      // Cancelled
)

// ============================================================================
// PROJECT CATEGORY CONSTANTS
// ============================================================================
// ONLY these categories are allowed - no data entry or repetitive tasks!

const (
	CategoryWebDevelopment    = "web_development"
	CategoryMobileDevelopment = "mobile_development"
	CategoryUIUXDesign        = "ui_ux_design"
	CategoryDataScience       = "data_science"
	CategoryDevOps            = "devops"
	CategoryContentWriting    = "content_writing"
	CategoryVideoEditing      = "video_editing"
	CategoryMarketing         = "marketing"
	CategoryProductManagement = "product_management"
)

// AllowedCategories returns list of valid categories
func AllowedCategories() []string {
	return []string{
		CategoryWebDevelopment,
		CategoryMobileDevelopment,
		CategoryUIUXDesign,
		CategoryDataScience,
		CategoryDevOps,
		CategoryContentWriting,
		CategoryVideoEditing,
		CategoryMarketing,
		CategoryProductManagement,
	}
}

// IsValidCategory checks if a category is allowed
func IsValidCategory(category string) bool {
	for _, c := range AllowedCategories() {
		if c == category {
			return true
		}
	}
	return false
}

// ============================================================================
// HELPER METHODS
// ============================================================================

// IsOpen returns true if project is accepting applications
func (p *Project) IsOpen() bool {
	return p.Status == ProjectStatusOpen
}

// CanApply checks if a seeker with given tier can apply
func (p *Project) CanApply(seekerTier string) bool {
	if !p.IsOpen() {
		return false
	}

	// Tier hierarchy: seedling < growing < established < star
	tierRank := map[string]int{
		TierSeedling:    1,
		TierGrowing:     2,
		TierEstablished: 3,
		TierStar:        4,
	}

	return tierRank[seekerTier] >= tierRank[p.MinTier]
}
