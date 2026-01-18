// ============================================================================
// Review Model - Feedback Between Seekers and Providers
// ============================================================================
//
// PURPOSE:
// After a project is completed, both parties can leave reviews.
// Reviews build trust on the platform and help others make decisions.
//
// TWO-WAY REVIEWS:
// 1. Provider reviews Seeker - Quality of work, communication, reliability
// 2. Seeker reviews Provider - Mentorship, work quality, learning experience
//
// WHY REVIEWS ARE CRITICAL:
// 1. Bad actors get exposed and removed
// 2. Good actors build reputation
// 3. Helps seekers choose good providers
// 4. Helps providers identify quality seekers
// 5. Platform can identify patterns of exploitation
//
// DELAYED PUBLISHING:
// Reviews are made public after 30 days to:
// - Prevent revenge reviews
// - Allow both parties to review without seeing other's first
// - Reduce emotional/reactive reviews
//
// TABLE NAME: reviews
// ============================================================================

package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type Review struct {
	// Primary key
	ID string `gorm:"type:uuid;primaryKey" json:"id"`

	// ========================================================================
	// PARTICIPANTS
	// ========================================================================

	// AuthorID - Who wrote this review
	AuthorID string `gorm:"type:uuid;index;not null" json:"author_id"`

	// SubjectID - Who is being reviewed
	SubjectID string `gorm:"type:uuid;index;not null" json:"subject_id"`

	// ProjectID - Which project this review is about
	ProjectID string `gorm:"type:uuid;index" json:"project_id"`

	// ========================================================================
	// REVIEW CONTENT
	// ========================================================================

	// Rating - Overall rating (1-5 stars)
	Rating int `gorm:"not null" json:"rating"`

	// Content - Written review/feedback
	Content string `gorm:"type:text" json:"content"`

	// ========================================================================
	// DETAILED RATINGS (Optional, more granular feedback)
	// ========================================================================

	// CommunicationRating - How well did they communicate? (1-5)
	CommunicationRating *int `json:"communication_rating,omitempty"`

	// QualityRating - Quality of work/project? (1-5)
	QualityRating *int `json:"quality_rating,omitempty"`

	// TimelinessRating - Did they meet deadlines? (1-5)
	TimelinessRating *int `json:"timeliness_rating,omitempty"`

	// LearningRating - How much did seeker learn? (1-5)
	// Only applicable for seeker reviews of providers
	LearningRating *int `json:"learning_rating,omitempty"`

	// MentoringRating - How good was the mentorship? (1-5)
	// Only applicable for seeker reviews of providers
	MentoringRating *int `json:"mentoring_rating,omitempty"`

	// ========================================================================
	// VISIBILITY
	// ========================================================================

	// IsPublic - Is this review visible to others?
	// Reviews become public 30 days after both parties have submitted
	IsPublic bool `gorm:"default:false" json:"is_public"`

	// PublishedAt - When the review became public
	PublishedAt *time.Time `json:"published_at,omitempty"`

	// ========================================================================
	// TIMESTAMPS
	// ========================================================================

	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	// ========================================================================
	// RELATIONSHIPS
	// ========================================================================

	// Author - User who wrote the review
	Author User `gorm:"foreignKey:AuthorID" json:"author,omitempty"`

	// Subject - User being reviewed
	Subject User `gorm:"foreignKey:SubjectID" json:"subject,omitempty"`

	// Project - The project this review is about
	Project *Project `gorm:"foreignKey:ProjectID" json:"project,omitempty"`
}

// BeforeCreate generates UUID
func (r *Review) BeforeCreate(tx *gorm.DB) error {
	if r.ID == "" {
		r.ID = uuid.New().String()
	}
	return nil
}

// TableName specifies the database table name
func (Review) TableName() string {
	return "reviews"
}

// ============================================================================
// HELPER METHODS
// ============================================================================

// IsPositive returns true if this is a positive review (4+ stars)
func (r *Review) IsPositive() bool {
	return r.Rating >= 4
}

// IsNegative returns true if this is a negative review (2 or less stars)
func (r *Review) IsNegative() bool {
	return r.Rating <= 2
}

// AverageDetailedRating calculates average of all detailed ratings provided
func (r *Review) AverageDetailedRating() float64 {
	var sum, count float64

	if r.CommunicationRating != nil {
		sum += float64(*r.CommunicationRating)
		count++
	}
	if r.QualityRating != nil {
		sum += float64(*r.QualityRating)
		count++
	}
	if r.TimelinessRating != nil {
		sum += float64(*r.TimelinessRating)
		count++
	}
	if r.LearningRating != nil {
		sum += float64(*r.LearningRating)
		count++
	}
	if r.MentoringRating != nil {
		sum += float64(*r.MentoringRating)
		count++
	}

	if count == 0 {
		return float64(r.Rating) // Fall back to overall rating
	}
	return sum / count
}
