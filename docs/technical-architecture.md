# SkillForge - Technical Architecture & Stack

## Table of Contents
1. [System Requirements](#system-requirements)
2. [Tech Stack](#tech-stack)
3. [System Architecture](#system-architecture)
4. [Database Design](#database-design)
5. [Low Latency Strategies](#low-latency-strategies)
6. [Professional Practices](#professional-practices)
7. [Security](#security)
8. [Monitoring & Observability](#monitoring--observability)

---

## System Requirements

### Core Features
1. **User Authentication & Profiles** (Seekers + Providers)
2. **Job/Project Posting & Management**
3. **Application & Matching System**
4. **Real-time Messaging/Communication**
5. **Review & Rating System**
6. **Skill Verification System** (Challenges, GitHub analysis)
7. **Portfolio/Certificate Generation**
8. **Admin Dashboard** (Moderation, analytics)
9. **Notification System** (Email, push, in-app)
10. **Payment System** (Deposits, fees)

### Non-Functional Requirements
| Requirement | Target |
|-------------|--------|
| API Response Time | < 100ms |
| Page Load (FCP) | < 1 second |
| Uptime | 99.9% |
| Scalability | 10K → 1M users |
| SEO | Public profiles indexable |

---

## Tech Stack

### Complete Stack Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         TECH STACK                                       │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  FRONTEND                                                                │
│  ├─ Framework:        React 18                                          │
│  ├─ Build Tool:       Vite                                              │
│  ├─ Language:         TypeScript                                         │
│  ├─ Routing:          TanStack Router                                   │
│  ├─ State:            TanStack Query + Zustand                          │
│  ├─ Styling:          Tailwind CSS + shadcn/ui                          │
│  ├─ Forms:            React Hook Form + Zod                             │
│  ├─ Animations:       Framer Motion                                      │
│  └─ HTTP Client:      Axios                                             │
│                                                                          │
│  BACKEND                                                                 │
│  ├─ Language:         Go 1.22+                                          │
│  ├─ Web Framework:    Gin                                               │
│  ├─ ORM:              GORM                                              │
│  ├─ Validation:       go-playground/validator                           │
│  ├─ Auth:             JWT (golang-jwt) + OAuth2                         │
│  ├─ Config:           Viper                                              │
│  ├─ Logging:          Zap                                               │
│  ├─ API Docs:         Swaggo (Swagger)                                  │
│  └─ Testing:          testify                                           │
│                                                                          │
│  DATABASE                                                                │
│  ├─ Primary:          PostgreSQL (Supabase)                             │
│  ├─ Cache:            Redis (Upstash)                                   │
│  ├─ Migrations:       GORM Auto-Migrate + golang-migrate                │
│  └─ Files:            Supabase Storage / Cloudflare R2                  │
│                                                                          │
│  INFRASTRUCTURE                                                          │
│  ├─ Frontend:         Vercel                                             │
│  ├─ Backend:          Railway                                           │
│  ├─ Database:         Supabase                                          │
│  ├─ Redis:            Upstash                                           │
│  └─ CDN:              Cloudflare                                         │
│                                                                          │
│  DEV TOOLS                                                               │
│  ├─ Monorepo:         Turborepo                                          │
│  ├─ Package Manager:  pnpm                                               │
│  ├─ Linting (Go):     golangci-lint                                     │
│  ├─ Linting (TS):     ESLint + Prettier                                 │
│  ├─ Testing:          Vitest (FE) + Go test (BE)                        │
│  ├─ CI/CD:            GitHub Actions                                     │
│  ├─ Hot Reload:       Air (Go)                                          │
│  └─ Containers:       Docker + Docker Compose                           │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        PRODUCTION ARCHITECTURE                           │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│     ┌─────────────┐                                                      │
│     │   Users     │                                                      │
│     │  (Browser)  │                                                      │
│     └──────┬──────┘                                                      │
│            │                                                             │
│            ▼                                                             │
│     ┌─────────────────────────────────────────────────┐                 │
│     │              CLOUDFLARE                          │                 │
│     │  ┌─────────────────┐  ┌─────────────────────┐   │                 │
│     │  │  CDN (Static)   │  │  DDoS Protection    │   │                 │
│     │  │  React App      │  │  WAF                │   │                 │
│     │  └────────┬────────┘  └─────────────────────┘   │                 │
│     └───────────┼─────────────────────────────────────┘                 │
│                 │                                                        │
│      ┌──────────┴──────────┐                                            │
│      │                     │                                            │
│      ▼                     ▼                                            │
│  ┌────────────┐      ┌────────────────────────────────────────┐        │
│  │  VERCEL    │      │               RAILWAY                  │        │
│  │  ─────────  │      │  ┌──────────────────────────────────┐ │        │
│  │  React SPA │      │  │         GO API SERVER             │ │        │
│  │  (Static)  │      │  │                                   │ │        │
│  │            │      │  │  Gin + GORM + JWT                 │ │        │
│  │  • Vite    │      │  │                                   │ │        │
│  │  • React   │      │  └──────────────────────────────────┘ │        │
│  │  • TS      │      │                 │                      │        │
│  └─────┬──────┘      └─────────────────┼──────────────────────┘        │
│        │                               │                                │
│        │   REST API                    │                                │
│        └──────────────────────────────►│                                │
│                                        │                                │
│                    ┌───────────────────┼───────────────────┐           │
│                    │                   │                   │           │
│                    ▼                   ▼                   ▼           │
│            ┌─────────────┐     ┌─────────────┐     ┌─────────────┐    │
│            │ PostgreSQL  │     │    Redis    │     │  Supabase   │    │
│            │  (Supabase) │     │  (Upstash)  │     │  Storage    │    │
│            └─────────────┘     └─────────────┘     └─────────────┘    │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
skillforge/
│
├── apps/
│   ├── web/                      # React frontend
│   │   ├── src/
│   │   │   ├── components/       # UI components
│   │   │   │   ├── ui/          # shadcn components
│   │   │   │   ├── forms/       # Form components
│   │   │   │   ├── layouts/     # Layout components
│   │   │   │   └── features/    # Feature components
│   │   │   ├── pages/           # Route pages
│   │   │   ├── hooks/           # Custom hooks
│   │   │   ├── lib/             # Utilities
│   │   │   ├── services/        # API services
│   │   │   ├── stores/          # Zustand stores
│   │   │   ├── types/           # TypeScript types
│   │   │   └── main.tsx
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   ├── tailwind.config.js
│   │   └── package.json
│   │
│   └── api/                      # Go backend
│       ├── cmd/
│       │   └── server/
│       │       └── main.go       # Entry point
│       ├── internal/
│       │   ├── config/           # Configuration
│       │   ├── models/           # GORM models
│       │   ├── repository/       # Database access
│       │   ├── services/         # Business logic
│       │   ├── handlers/         # HTTP handlers
│       │   ├── middleware/       # Middleware
│       │   ├── router/           # Routes
│       │   └── utils/            # Helpers
│       ├── pkg/                  # Shared packages
│       ├── migrations/           # SQL migrations
│       ├── docs/                 # Swagger docs
│       ├── go.mod
│       ├── go.sum
│       ├── Makefile
│       └── Dockerfile
│
├── docker/
│   └── docker-compose.yml        # Local development
│
├── docs/                         # Documentation
│
├── .github/
│   └── workflows/                # CI/CD
│
├── turbo.json
├── package.json
└── pnpm-workspace.yaml
```

---

## Database Schema (GORM Models)

### Core Models

```go
// User model
type User struct {
    ID            string    `gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
    Email         string    `gorm:"uniqueIndex;not null"`
    PasswordHash  string    `gorm:"not null"`
    Name          string    `gorm:"not null"`
    Role          string    `gorm:"type:varchar(20);default:'seeker'"` // seeker, provider, admin
    Tier          string    `gorm:"type:varchar(20);default:'seedling'"` // seedling, growing, established, star
    EmailVerified bool      `gorm:"default:false"`
    Avatar        string
    CreatedAt     time.Time
    UpdatedAt     time.Time
    DeletedAt     gorm.DeletedAt `gorm:"index"`

    // Relations
    Profile         *Profile
    ProviderProfile *ProviderProfile
    Projects        []Project        `gorm:"foreignKey:ProviderID"`
    Applications    []Application    `gorm:"foreignKey:SeekerID"`
}

// Profile (for Seekers)
type Profile struct {
    ID           string `gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
    UserID       string `gorm:"type:uuid;uniqueIndex"`
    Headline     string
    Bio          string
    Location     string
    LinkedInURL  string
    GitHubURL    string
    PortfolioURL string
    Skills       pq.StringArray `gorm:"type:text[]"`
    
    // Verification & Scores
    GitHubVerified  bool    `gorm:"default:false"`
    HonestyScore    float64 `gorm:"default:0"`
    LearningVelocity float64 `gorm:"default:0"`
    
    CreatedAt time.Time
    UpdatedAt time.Time
}

// ProviderProfile (for Companies)
type ProviderProfile struct {
    ID             string `gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
    UserID         string `gorm:"type:uuid;uniqueIndex"`
    CompanyName    string `gorm:"not null"`
    CompanyWebsite string
    CompanyLogo    string
    Description    string
    Industry       string
    CompanySize    string
    Verified       bool    `gorm:"default:false"`
    AvgRating      float64 `gorm:"default:0"`
    
    CreatedAt time.Time
    UpdatedAt time.Time
}

// Project
type Project struct {
    ID              string         `gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
    ProviderID      string         `gorm:"type:uuid;index"`
    Title           string         `gorm:"not null"`
    Description     string         `gorm:"not null"`
    Category        string         `gorm:"type:varchar(50);index"`
    Skills          pq.StringArray `gorm:"type:text[]"`
    DurationWeeks   int
    HoursPerWeek    int
    Deliverables    pq.StringArray `gorm:"type:text[]"`
    LearningOutcomes pq.StringArray `gorm:"type:text[]"`
    Status          string         `gorm:"type:varchar(20);default:'draft';index"`
    MinTier         string         `gorm:"type:varchar(20);default:'seedling'"`
    
    // Relations
    Provider     User          `gorm:"foreignKey:ProviderID"`
    Applications []Application `gorm:"foreignKey:ProjectID"`
    
    CreatedAt   time.Time
    UpdatedAt   time.Time
    PublishedAt *time.Time
}

// Application
type Application struct {
    ID             string    `gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
    ProjectID      string    `gorm:"type:uuid;index"`
    SeekerID       string    `gorm:"type:uuid;index"`
    CoverLetter    string
    PortfolioLinks pq.StringArray `gorm:"type:text[]"`
    Status         string    `gorm:"type:varchar(20);default:'pending'"`
    
    // Relations
    Project Project `gorm:"foreignKey:ProjectID"`
    Seeker  User    `gorm:"foreignKey:SeekerID"`
    
    CreatedAt time.Time
    UpdatedAt time.Time
}

// Review
type Review struct {
    ID        string `gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
    AuthorID  string `gorm:"type:uuid;index"`
    SubjectID string `gorm:"type:uuid;index"`
    ProjectID string `gorm:"type:uuid"`
    Rating    int    `gorm:"not null"`
    Content   string
    IsPublic  bool   `gorm:"default:false"`
    
    CreatedAt time.Time
}
```

---

## API Endpoints (REST)

### Authentication
```
POST   /api/v1/auth/register     - Register new user
POST   /api/v1/auth/login        - Login
POST   /api/v1/auth/logout       - Logout
POST   /api/v1/auth/refresh      - Refresh token
GET    /api/v1/auth/me           - Get current user
```

### Users & Profiles
```
GET    /api/v1/users/:id         - Get user profile (public)
PUT    /api/v1/users/profile     - Update own profile
PUT    /api/v1/users/avatar      - Upload avatar
```

### Projects
```
GET    /api/v1/projects          - List projects (with filters)
GET    /api/v1/projects/:id      - Get project details
POST   /api/v1/projects          - Create project (provider only)
PUT    /api/v1/projects/:id      - Update project
DELETE /api/v1/projects/:id      - Delete project
POST   /api/v1/projects/:id/publish - Publish project
```

### Applications
```
GET    /api/v1/applications              - List my applications
POST   /api/v1/applications              - Apply to project
GET    /api/v1/applications/:id          - Get application details
PUT    /api/v1/applications/:id/status   - Update status (provider)
GET    /api/v1/projects/:id/applications - Get project applications
```

### Reviews
```
POST   /api/v1/reviews           - Create review
GET    /api/v1/users/:id/reviews - Get user reviews
```

---

## Development Commands

```bash
# Root commands (Turborepo)
pnpm dev          # Start all apps in dev mode
pnpm build        # Build all apps
pnpm lint         # Lint all apps
pnpm test         # Run all tests

# Backend (apps/api)
make run          # Run with hot reload (Air)
make build        # Build binary
make test         # Run tests
make swagger      # Generate Swagger docs
make migrate      # Run migrations

# Frontend (apps/web)  
pnpm dev          # Start Vite dev server
pnpm build        # Build for production
pnpm preview      # Preview production build
```

---

## MVP Phases

### Phase 1: Foundation (Week 1-2)
- [x] Project setup (monorepo, Docker)
- [ ] Go API structure (Gin, GORM)
- [ ] Database models & migrations
- [ ] Authentication (JWT)
- [ ] React app setup (Vite, Tailwind)
- [ ] Basic routing & layouts

### Phase 2: Core Features (Week 3-4)
- [ ] User registration & login
- [ ] Profile management
- [ ] Project CRUD
- [ ] Project listing & search
- [ ] Application system

### Phase 3: Reviews & Communication (Week 5-6)
- [ ] Review system
- [ ] Email notifications
- [ ] Dashboard for seekers
- [ ] Dashboard for providers

### Phase 4: Polish & Deploy (Week 7-8)
- [ ] Tier system
- [ ] Admin moderation
- [ ] Production deployment
- [ ] Performance optimization
