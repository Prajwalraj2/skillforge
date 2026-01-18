// ============================================================================
// ProviderProfile Model - Company/Provider Information
// ============================================================================
//
// PURPOSE:
// Stores information about companies or individuals who post projects.
// This is the "employer" side of the marketplace.
//
// WHY SEPARATE FROM USER?
// 1. Providers have different data than seekers (company info vs personal)
// 2. A user can switch roles - this allows flexibility
// 3. Company information has different validation rules
// 4. Verification process is different for companies
//
// TABLE NAME: provider_profiles
// ============================================================================

package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type ProviderProfile struct {
	// Primary key
	ID string `gorm:"type:uuid;primaryKey" json:"id"`

	// Foreign key to User - one profile per provider
	UserID string `gorm:"type:uuid;uniqueIndex;not null" json:"user_id"`

	// ========================================================================
	// COMPANY INFORMATION
	// ========================================================================

	// CompanyName - The name of the company or individual
	CompanyName string `gorm:"not null" json:"company_name"`

	// CompanyWebsite - Official website URL
	CompanyWebsite string `json:"company_website,omitempty"`

	// CompanyLogo - URL to company logo image
	CompanyLogo string `json:"company_logo,omitempty"`

	// Description - About the company, what they do
	Description string `gorm:"type:text" json:"description,omitempty"`

	// Industry - What sector they operate in
	// Examples: "Technology", "Healthcare", "Education", "Finance"
	Industry string `gorm:"type:varchar(100)" json:"industry,omitempty"`

	// CompanySize - How big is the company
	// Examples: "1-10", "11-50", "51-200", "201-500", "500+"
	CompanySize string `gorm:"type:varchar(50)" json:"company_size,omitempty"`

	// ========================================================================
	// VERIFICATION & TRUST
	// ========================================================================

	// Verified - Has the platform verified this is a legitimate company?
	// Verified providers get a badge and more trust from seekers
	Verified bool `gorm:"default:false" json:"verified"`

	// DepositPaid - Have they paid the good-faith deposit?
	// Deposit is refunded if they maintain good reviews
	DepositPaid bool `gorm:"default:false" json:"deposit_paid"`

	// ========================================================================
	// STATISTICS
	// ========================================================================

	// ProjectsPosted - Total number of projects they've posted
	ProjectsPosted int `gorm:"default:0" json:"projects_posted"`

	// SeekersHired - How many seekers they've worked with
	SeekersHired int `gorm:"default:0" json:"seekers_hired"`

	// SeekersHiredFullTime - How many seekers got full-time jobs after
	SeekersHiredFullTime int `gorm:"default:0" json:"seekers_hired_fulltime"`

	// AverageRating - Average rating from seekers (1-5)
	AverageRating float64 `gorm:"default:0" json:"average_rating"`

	// TotalReviews - Number of reviews received
	TotalReviews int `gorm:"default:0" json:"total_reviews"`

	// ========================================================================
	// TIMESTAMPS
	// ========================================================================

	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// BeforeCreate generates UUID
func (p *ProviderProfile) BeforeCreate(tx *gorm.DB) error {
	if p.ID == "" {
		p.ID = uuid.New().String()
	}
	return nil
}

// TableName specifies the database table name
func (ProviderProfile) TableName() string {
	return "provider_profiles"
}
