// ============================================================================
// Package response - Standardized API Response Helpers
// ============================================================================
//
// PURPOSE:
// Provides consistent JSON response formatting across all API endpoints.
// Every response from our API follows the same structure, making it easy
// for frontend developers to handle responses.
//
// WHY STANDARDIZE RESPONSES?
// 1. Frontend always knows what structure to expect
// 2. Consistent error handling
// 3. Easy to add metadata (pagination, etc.)
// 4. Cleaner handler code (no repetitive JSON formatting)
//
// RESPONSE STRUCTURE:
// {
//   "success": true/false,
//   "message": "Human readable message",
//   "data": { ... } or null,
//   "error": { ... } or null,
//   "meta": { ... } or null
// }
//
// ============================================================================

package response

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// ============================================================================
// RESPONSE STRUCTURES
// ============================================================================

// Response is the standard API response wrapper
type Response struct {
	// Success indicates if the request was successful
	Success bool `json:"success"`

	// Message is a human-readable message about the result
	Message string `json:"message"`

	// Data contains the actual response payload (for successful requests)
	Data interface{} `json:"data,omitempty"`

	// Error contains error details (for failed requests)
	Error *ErrorInfo `json:"error,omitempty"`

	// Meta contains additional metadata (pagination, etc.)
	Meta *Meta `json:"meta,omitempty"`
}

// ErrorInfo contains detailed error information
type ErrorInfo struct {
	// Code is a machine-readable error code
	// Example: "VALIDATION_ERROR", "UNAUTHORIZED", "NOT_FOUND"
	Code string `json:"code"`

	// Details contains additional error context
	// For validation errors, this might contain field-specific errors
	Details interface{} `json:"details,omitempty"`
}

// Meta contains metadata for responses
type Meta struct {
	// Pagination info
	Page       int   `json:"page,omitempty"`
	PerPage    int   `json:"per_page,omitempty"`
	Total      int64 `json:"total,omitempty"`
	TotalPages int   `json:"total_pages,omitempty"`
}

// ============================================================================
// SUCCESS RESPONSES
// ============================================================================

// Success sends a success response with data
// Use this for successful GET, POST, PUT requests that return data
//
// Example usage:
//
//	response.Success(c, http.StatusOK, "User retrieved successfully", user)
func Success(c *gin.Context, statusCode int, message string, data interface{}) {
	c.JSON(statusCode, Response{
		Success: true,
		Message: message,
		Data:    data,
	})
}

// SuccessWithMeta sends a success response with data and metadata
// Use this for paginated lists
//
// Example usage:
//
//	response.SuccessWithMeta(c, http.StatusOK, "Projects retrieved", projects, &response.Meta{
//	    Page: 1, PerPage: 20, Total: 100, TotalPages: 5,
//	})
func SuccessWithMeta(c *gin.Context, statusCode int, message string, data interface{}, meta *Meta) {
	c.JSON(statusCode, Response{
		Success: true,
		Message: message,
		Data:    data,
		Meta:    meta,
	})
}

// Created sends a 201 Created response
// Use this when a new resource is created (POST)
//
// Example usage:
//
//	response.Created(c, "Project created successfully", project)
func Created(c *gin.Context, message string, data interface{}) {
	Success(c, http.StatusCreated, message, data)
}

// OK sends a 200 OK response
// Shorthand for Success with StatusOK
//
// Example usage:
//
//	response.OK(c, "Operation successful", data)
func OK(c *gin.Context, message string, data interface{}) {
	Success(c, http.StatusOK, message, data)
}

// NoContent sends a 204 No Content response
// Use this for successful DELETE operations
//
// Example usage:
//
//	response.NoContent(c)
func NoContent(c *gin.Context) {
	c.Status(http.StatusNoContent)
}

// ============================================================================
// ERROR RESPONSES
// ============================================================================

// Error sends an error response
// Base function for all error responses
//
// Example usage:
//
//	response.Error(c, http.StatusBadRequest, "Invalid input", "VALIDATION_ERROR", details)
func Error(c *gin.Context, statusCode int, message string, code string, details interface{}) {
	c.JSON(statusCode, Response{
		Success: false,
		Message: message,
		Error: &ErrorInfo{
			Code:    code,
			Details: details,
		},
	})
}

// BadRequest sends a 400 Bad Request response
// Use for invalid input, validation errors
//
// Example usage:
//
//	response.BadRequest(c, "Email is required", validationErrors)
func BadRequest(c *gin.Context, message string, details interface{}) {
	Error(c, http.StatusBadRequest, message, "BAD_REQUEST", details)
}

// ValidationError sends a 400 response specifically for validation failures
// Use when request body fails validation
//
// Example usage:
//
//	response.ValidationError(c, "Validation failed", map[string]string{
//	    "email": "Invalid email format",
//	    "password": "Must be at least 8 characters",
//	})
func ValidationError(c *gin.Context, message string, details interface{}) {
	Error(c, http.StatusBadRequest, message, "VALIDATION_ERROR", details)
}

// Unauthorized sends a 401 Unauthorized response
// Use when authentication is required but not provided or invalid
//
// Example usage:
//
//	response.Unauthorized(c, "Invalid token")
func Unauthorized(c *gin.Context, message string) {
	Error(c, http.StatusUnauthorized, message, "UNAUTHORIZED", nil)
}

// Forbidden sends a 403 Forbidden response
// Use when user is authenticated but doesn't have permission
//
// Example usage:
//
//	response.Forbidden(c, "You don't have permission to access this resource")
func Forbidden(c *gin.Context, message string) {
	Error(c, http.StatusForbidden, message, "FORBIDDEN", nil)
}

// NotFound sends a 404 Not Found response
// Use when the requested resource doesn't exist
//
// Example usage:
//
//	response.NotFound(c, "Project not found")
func NotFound(c *gin.Context, message string) {
	Error(c, http.StatusNotFound, message, "NOT_FOUND", nil)
}

// Conflict sends a 409 Conflict response
// Use when the request conflicts with existing data
//
// Example usage:
//
//	response.Conflict(c, "Email already exists")
func Conflict(c *gin.Context, message string) {
	Error(c, http.StatusConflict, message, "CONFLICT", nil)
}

// TooManyRequests sends a 429 Too Many Requests response
// Use when rate limiting kicks in
//
// Example usage:
//
//	response.TooManyRequests(c, "Too many requests, please try again later")
func TooManyRequests(c *gin.Context, message string) {
	Error(c, http.StatusTooManyRequests, message, "TOO_MANY_REQUESTS", nil)
}

// InternalServerError sends a 500 Internal Server Error response
// Use for unexpected server errors (don't expose internal details!)
//
// Example usage:
//
//	response.InternalServerError(c, "An unexpected error occurred")
func InternalServerError(c *gin.Context, message string) {
	Error(c, http.StatusInternalServerError, message, "INTERNAL_ERROR", nil)
}

// ============================================================================
// PAGINATION HELPER
// ============================================================================

// NewMeta creates a new Meta struct for paginated responses
//
// Example usage:
//
//	meta := response.NewMeta(page, perPage, totalCount)
func NewMeta(page, perPage int, total int64) *Meta {
	totalPages := int(total) / perPage
	if int(total)%perPage > 0 {
		totalPages++
	}

	return &Meta{
		Page:       page,
		PerPage:    perPage,
		Total:      total,
		TotalPages: totalPages,
	}
}
