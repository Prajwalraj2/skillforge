# ============================================================================
# SkillForge API - Makefile
# ============================================================================
#
# PURPOSE:
# Provides convenient commands for common development tasks.
# Run 'make help' to see all available commands.
#
# USAGE:
#   make run      - Run the server with hot reload
#   make build    - Build the binary
#   make test     - Run tests
#   make swagger  - Generate Swagger docs
#
# ============================================================================

# Go parameters
GOCMD=go
GOBUILD=$(GOCMD) build
GORUN=$(GOCMD) run
GOTEST=$(GOCMD) test
GOVET=$(GOCMD) vet
GOMOD=$(GOCMD) mod

# Binary name
BINARY_NAME=skillforge-api

# Main package path
MAIN_PATH=./cmd/server

# Build directory
BUILD_DIR=./bin

# ============================================================================
# DEFAULT TARGET
# ============================================================================

.DEFAULT_GOAL := help

# ============================================================================
# HELP
# ============================================================================

.PHONY: help
help: ## Show this help message
	@echo "SkillForge API - Available Commands:"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# ============================================================================
# DEVELOPMENT
# ============================================================================

.PHONY: run
run: ## Run the server (development mode)
	$(GORUN) $(MAIN_PATH)/main.go

.PHONY: run-hot
run-hot: ## Run with hot reload (requires Air: go install github.com/cosmtrek/air@latest)
	air

.PHONY: dev
dev: ## Start all services (Docker + API)
	@echo "Starting Docker services..."
	cd ../../docker && docker-compose up -d
	@echo "Waiting for services to be ready..."
	@sleep 3
	@echo "Starting API server..."
	$(GORUN) $(MAIN_PATH)/main.go

# ============================================================================
# BUILD
# ============================================================================

.PHONY: build
build: ## Build the binary
	@mkdir -p $(BUILD_DIR)
	$(GOBUILD) -o $(BUILD_DIR)/$(BINARY_NAME) $(MAIN_PATH)
	@echo "Binary built: $(BUILD_DIR)/$(BINARY_NAME)"

.PHONY: build-linux
build-linux: ## Build for Linux (for deployment)
	@mkdir -p $(BUILD_DIR)
	GOOS=linux GOARCH=amd64 $(GOBUILD) -o $(BUILD_DIR)/$(BINARY_NAME)-linux $(MAIN_PATH)
	@echo "Linux binary built: $(BUILD_DIR)/$(BINARY_NAME)-linux"

.PHONY: clean
clean: ## Clean build artifacts
	rm -rf $(BUILD_DIR)
	@echo "Build artifacts cleaned"

# ============================================================================
# TESTING
# ============================================================================

.PHONY: test
test: ## Run all tests
	$(GOTEST) -v ./...

.PHONY: test-coverage
test-coverage: ## Run tests with coverage report
	$(GOTEST) -v -coverprofile=coverage.out ./...
	$(GOCMD) tool cover -html=coverage.out -o coverage.html
	@echo "Coverage report generated: coverage.html"

# ============================================================================
# CODE QUALITY
# ============================================================================

.PHONY: lint
lint: ## Run linter (requires golangci-lint)
	golangci-lint run ./...

.PHONY: vet
vet: ## Run go vet
	$(GOVET) ./...

.PHONY: fmt
fmt: ## Format code
	$(GOCMD) fmt ./...

.PHONY: tidy
tidy: ## Tidy and verify dependencies
	$(GOMOD) tidy
	$(GOMOD) verify

# ============================================================================
# SWAGGER / API DOCS
# ============================================================================

.PHONY: swagger
swagger: ## Generate Swagger documentation (requires swag)
	swag init -g cmd/server/main.go -o docs
	@echo "Swagger docs generated in ./docs"

.PHONY: swagger-install
swagger-install: ## Install swag CLI tool
	go install github.com/swaggo/swag/cmd/swag@latest

# ============================================================================
# DATABASE
# ============================================================================

.PHONY: db-up
db-up: ## Start database (Docker)
	cd ../../docker && docker-compose up -d postgres redis
	@echo "Database started"

.PHONY: db-down
db-down: ## Stop database (Docker)
	cd ../../docker && docker-compose down
	@echo "Database stopped"

.PHONY: db-reset
db-reset: ## Reset database (WARNING: deletes all data)
	cd ../../docker && docker-compose down -v
	cd ../../docker && docker-compose up -d postgres redis
	@echo "Database reset complete"

# ============================================================================
# TOOLS INSTALLATION
# ============================================================================

.PHONY: tools
tools: ## Install development tools
	@echo "Installing development tools..."
	go install github.com/cosmtrek/air@latest
	go install github.com/swaggo/swag/cmd/swag@latest
	go install github.com/golangci/golangci-lint/cmd/golangci-lint@latest
	@echo "Tools installed successfully"

