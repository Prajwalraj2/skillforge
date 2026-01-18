// ============================================================================
// Application Model - Project Applications from Seekers
// ============================================================================
//
// PURPOSE:
// When a seeker wants to work on a project, they submit an Application.
// This model tracks the entire application process from submission to
// acceptance/rejection.
//
// APPLICATION LIFECYCLE:
// 1. PENDING - Seeker submitted, waiting for provider review
// 2. REVIEWED - Provider has looked at it
// 3. TRIAL_TASK - Provider assigned a small trial task
// 4. ACCEPTED - Seeker is selected for the project
// 5. REJECTED - Application was not successful
// 6. WITHDRAWN - Seeker withdrew their application
//
// WHY TRACK APPLICATIONS?
// 1. Providers need to see who applied
// 2. Seekers need to track their applications
// 3. Platform can analyze match rates
// 4. Historical data for recommendations
//
// TABLE NAME: applications
// ============================================================================

package models

import (
	"time"

	"github.com/google/uuid"
	"github.com/lib/pq"
	"gorm.io/gorm"
)

type Application struct {
	// Primary key
	ID string `gorm:"type:uuid;primaryKey" json:"id"`

	// Foreign key to Project
	ProjectID string `gorm:"type:uuid;index;not null" json:"project_id"`

	// Foreign key to User (the seeker applying)
	SeekerID string `gorm:"type:uuid;index;not null" json:"seeker_id"`

	// ========================================================================
	// APPLICATION CONTENT
	// ========================================================================

	// CoverLetter - Why they want this project, what they'll bring
	// This is important for providers to assess motivation and fit
	CoverLetter string `gorm:"type:text" json:"cover_letter"`

	// PortfolioLinks - Relevant work samples
	// Example: ["https://github.com/user/project", "https://portfolio.com/case-study"]
	PortfolioLinks pq.StringArray `gorm:"type:text[]" json:"portfolio_links"`

	// ========================================================================
	// APPLICATION STATUS
	// ========================================================================

	// Status - Current state of the application
	Status string `gorm:"type:varchar(20);default:'pending';index" json:"status"`

	// ========================================================================
	// TRIAL TASK (Optional step)
	// ========================================================================
	// Some providers may assign a small trial task before accepting

	// TrialTaskDescription - What the trial task is
	TrialTaskDescription string `gorm:"type:text" json:"trial_task_description,omitempty"`

	// TrialTaskDeadline - When trial must be completed
	TrialTaskDeadline *time.Time `json:"trial_task_deadline,omitempty"`

	// TrialTaskSubmission - Seeker's completed trial work
	TrialTaskSubmission string `gorm:"type:text" json:"trial_task_submission,omitempty"`

	// TrialTaskScore - Provider's rating of trial (0-100)
	TrialTaskScore *float64 `json:"trial_task_score,omitempty"`

	// ========================================================================
	// PROVIDER FEEDBACK
	// ========================================================================

	// ProviderNotes - Internal notes from provider (not shown to seeker)
	ProviderNotes string `gorm:"type:text" json:"-"`

	// RejectionReason - Why application was rejected (optional, for seeker feedback)
	RejectionReason string `gorm:"type:text" json:"rejection_reason,omitempty"`

	// ========================================================================
	// TIMESTAMPS
	// ========================================================================

	CreatedAt  time.Time  `json:"created_at"`
	UpdatedAt  time.Time  `json:"updated_at"`
	ReviewedAt *time.Time `json:"reviewed_at,omitempty"` // When provider first looked at it
	ResolvedAt *time.Time `json:"resolved_at,omitempty"` // When accepted/rejected

	// ========================================================================
	// RELATIONSHIPS
	// ========================================================================

	// Project - The project being applied to
	Project Project `gorm:"foreignKey:ProjectID" json:"project,omitempty"`

	// Seeker - The user who applied
	Seeker User `gorm:"foreignKey:SeekerID" json:"seeker,omitempty"`
}

// BeforeCreate generates UUID and sets timestamps
func (a *Application) BeforeCreate(tx *gorm.DB) error {
	if a.ID == "" {
		a.ID = uuid.New().String()
	}
	return nil
}

// TableName specifies the database table name
func (Application) TableName() string {
	return "applications"
}

// ============================================================================
// APPLICATION STATUS CONSTANTS
// ============================================================================

const (
	ApplicationStatusPending   = "pending"   // Submitted, awaiting review
	ApplicationStatusReviewed  = "reviewed"  // Provider has seen it
	ApplicationStatusTrialTask = "trial"     // Trial task assigned
	ApplicationStatusAccepted  = "accepted"  // Selected for project
	ApplicationStatusRejected  = "rejected"  // Not selected
	ApplicationStatusWithdrawn = "withdrawn" // Seeker withdrew
)

// ============================================================================
// HELPER METHODS
// ============================================================================

// IsPending returns true if application is awaiting review
func (a *Application) IsPending() bool {
	return a.Status == ApplicationStatusPending
}

// IsAccepted returns true if application was accepted
func (a *Application) IsAccepted() bool {
	return a.Status == ApplicationStatusAccepted
}

// CanWithdraw returns true if seeker can still withdraw
// Can't withdraw once accepted or already withdrawn
func (a *Application) CanWithdraw() bool {
	return a.Status != ApplicationStatusAccepted &&
		a.Status != ApplicationStatusWithdrawn &&
		a.Status != ApplicationStatusRejected
}

// NeedsTrialSubmission returns true if trial task is assigned but not submitted
func (a *Application) NeedsTrialSubmission() bool {
	return a.Status == ApplicationStatusTrialTask && a.TrialTaskSubmission == ""
}
