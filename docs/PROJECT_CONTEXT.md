# UniServe Project Context

## Project Summary

**UniServe** is a Smart University Campus Services Platform that consolidates complaint management, facility booking, maintenance requests, announcements, and notifications into a unified web application with AI-powered complaint routing.

**Course**: Full Stack Web Development Lab (CS-301L)  
**Institution**: Air University Islamabad  
**Instructor**: Mr. Abdullah  
**Submission**: December 10, 2026  
**Viva**: December 10–15, 2026

## Team Roles

| Reg ID | Name | Primary Responsibilities |
|--------|------|-------------------------|
| 242751 | Muhammad Farooq | Backend APIs (NestJS), AI module integration, deployment, CI/CD |
| 242703 | Urwa Imran | Database design & normalization, React dashboards, testing |

Both members contribute to documentation, testing, and integration work.

## Module List

### Core Modules (MVP)
1. **Auth** – Register, login, logout, JWT refresh, password reset, role-based guards
2. **Users** – Profile management, admin CRUD, role assignment, avatar upload
3. **Departments** – CRUD for campus departments (IT, Maintenance, Admin, etc.)
4. **Complaints** – Submit, track, comment, status workflow, AI classification
5. **Facilities** – Rooms, labs, halls with capacity and booking rules
6. **Bookings** – Reserve facilities with conflict prevention
7. **Maintenance** – Report and track facility issues
8. **Announcements** – Department/role-targeted broadcasts
9. **Notifications** – In-app alerts for status changes
10. **Audit** – System-wide action logging
11. **AI** – TF-IDF + Naive Bayes complaint classifier (Python-trained, NestJS inference)

### Extended Modules (if time permits)
12. **Lost & Found** – Report lost items, claim with verification
13. **Events** – Campus events with registration and QR check-in
14. **Transport** – Request campus shuttle/van
15. **Feedback** – Rate resolved requests
16. **FAQ/Knowledge Base** – Self-service articles
17. **SLA Policies** – Response/resolution deadlines by department and priority

## Tech Stack

| Layer | Technology | Key Libraries |
|-------|-----------|---------------|
| **Backend** | NestJS (Node.js + TypeScript) | TypeORM, Passport-JWT, bcrypt, class-validator, Helmet, throttler, Swagger |
| **Database** | PostgreSQL 16 | With pgAdmin for dev |
| **Frontend** | React 19 + Vite + TypeScript | React Router, Context API (or Redux Toolkit), Recharts |
| **AI/ML** | Python (scikit-learn) | TF-IDF, Multinomial Naive Bayes, exported to JSON |
| **Testing** | Jest + Supertest (backend), Vitest (frontend) | Unit and E2E tests |
| **CI/CD** | GitHub Actions | Lint, test, build on push/PR |
| **Deployment** | Docker Compose (dev), potential cloud deploy | Postgres, pgAdmin, backend containers |
| **Tools** | Git/GitHub, Postman, ESLint, Prettier, Husky | Conventional commits enforced |

## Folder Structure

```
uniserve-campus-platform/
├── backend/                # NestJS API
│   ├── src/
│   │   ├── auth/          # AuthModule (login, JWT, guards)
│   │   ├── users/         # UsersModule
│   │   ├── departments/   # DepartmentsModule
│   │   ├── complaints/    # ComplaintsModule (with AI integration)
│   │   ├── facilities/    # FacilitiesModule
│   │   ├── bookings/      # BookingsModule
│   │   ├── maintenance/   # MaintenanceModule
│   │   ├── announcements/ # AnnouncementsModule
│   │   ├── notifications/ # NotificationsModule
│   │   ├── ai/            # AiModule (loads JSON model)
│   │   ├── audit/         # AuditModule (global interceptor)
│   │   ├── common/        # Shared: filters, interceptors, guards, decorators, DTOs
│   │   ├── config/        # Configuration validation
│   │   ├── database/      # TypeORM config, migrations, seeds
│   │   └── main.ts        # Bootstrap
│   ├── test/              # E2E tests
│   ├── .env.example
│   ├── docker-compose.yml
│   ├── package.json
│   └── tsconfig.json
├── frontend/              # React app
│   ├── src/
│   │   ├── pages/        # Login, Register, Dashboards, ComplaintDetail, etc.
│   │   ├── components/   # Navbar, ProtectedRoute, Forms, Charts
│   │   ├── context/      # AuthContext, AppContext
│   │   ├── services/     # API client (axios)
│   │   └── utils/        # Helpers
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── ai/                    # Python ML training
│   ├── train.py          # Train and export model
│   ├── dataset.csv       # Labeled complaint data
│   ├── model.json        # Exported TF-IDF + classifier
│   └── requirements.txt
├── docs/                  # Documentation
│   ├── PROJECT_CONTEXT.md # This file
│   ├── requirements.md
│   ├── database/
│   │   ├── entities.md
│   │   ├── erd.mmd       # Mermaid ERD
│   │   └── normalization.md
│   ├── sprints/
│   │   ├── sprint-1.md
│   │   ├── sprint-2.md
│   │   ├── sprint-3.md
│   │   └── sprint-4.md
│   └── proposal/
├── postman/               # Postman collection + environment
├── .github/
│   ├── workflows/
│   │   └── ci.yml        # Lint, test, build
│   ├── ISSUE_TEMPLATE/
│   └── PULL_REQUEST_TEMPLATE.md
├── scripts/              # Utility scripts
├── .gitignore
├── CONTRIBUTING.md
└── README.md
```

## Coding Conventions

### TypeScript & NestJS
- **Strict mode** enabled in tsconfig
- **No `any` types** without explicit justification
- **DTOs for all inputs/outputs**: use `class-validator` decorators
- **Services contain business logic**, controllers are thin orchestrators
- **Dependency injection**: use constructor injection, avoid circular dependencies
- **Error handling**: throw built-in HTTP exceptions (`BadRequestException`, `NotFoundException`, etc.)
- **Naming**:
  - Entities: `User`, `Complaint` (singular)
  - DTOs: `CreateComplaintDto`, `UpdateUserDto`
  - Services: `ComplaintsService`, `UsersService`
  - Controllers: `ComplaintsController`, `UsersController`
  - Modules: `ComplaintsModule`, `UsersModule`

### Database & TypeORM
- **Use migrations** (no `synchronize: true` in production)
- **3NF normalization** with justification in docs
- **UUIDs for PKs** (or serial integers if simpler)
- **Foreign keys with ON DELETE behavior** (CASCADE, SET NULL, RESTRICT)
- **Enums for status/role fields**
- **Indexes** on frequently queried columns (email, status, timestamps)
- **Constraints**: UNIQUE, CHECK, NOT NULL
- **Transactions** for multi-step operations (booking creation, complaint assignment)

### React & Frontend
- **Functional components** with hooks (no class components)
- **Context API or Redux Toolkit** for global state (auth, theme)
- **TypeScript** for type safety
- **Folder structure**: pages/components/services/utils
- **API calls**: centralized in `services/api.ts` with axios interceptors
- **Protected routes**: wrap with `ProtectedRoute` component checking `AuthContext`

### Testing
- **Unit tests**: services and utilities (aim for >70% coverage)
- **E2E tests**: critical flows (register, login, create complaint, booking conflict)
- **Test naming**: `describe('UsersService')` → `it('should return user by id')`
- **Mocks**: use Jest mocks for external dependencies (database, HTTP)

### Git & Commits
- **Conventional Commits**: `feat(auth): add JWT refresh endpoint`
- **Branch naming**: `feature/s2-auth-module`, `fix/booking-validation`
- **PRs required** for all changes to `develop` and `main`
- **Squash or rebase** to keep history clean

### Documentation
- **Inline comments**: only for non-obvious logic
- **API docs**: Swagger decorators on all endpoints
- **README**: setup instructions, environment variables, common commands
- **ERD and architecture diagrams**: kept in `docs/` and version controlled

## Progress Checklist

### Sprint 1: Foundation & Planning (Nov 25–29) ✅
- [x] Project proposal submitted
- [x] Requirements documented
- [x] High-level database design
- [x] Repository structure created
- [x] CI workflow skeleton
- [x] Contributing guidelines

### Sprint 2: Backend Core (Nov 30–Dec 4) ✅
- [x] PostgreSQL schema designed (13 entities, 3NF)
- [x] TypeORM entities created
- [x] Initial migration written
- [x] Seed script with 190+ sample records
- [x] AuthModule (register, login, JWT, refresh, guards)
- [x] UsersModule (profile, CRUD, roles) - From Step 1
- [x] DepartmentsModule, FacilitiesModule - From Step 1
- [x] AuditModule (global logging interceptor) - From Step 1
- [x] ComplaintsModule (file upload, state machine, SLA, AI integration)
- [x] BookingsModule (conflict detection, recurring, approval)
- [x] AiModule (Python training, TypeScript inference, 90% accuracy)
- [x] Global exception filter, response interceptor
- [x] Jest unit tests (Auth, Complaints, Bookings, AI)
- [x] Swagger documentation setup
- [x] Docker Compose with Postgres + pgAdmin
- [x] CI pipeline updated (run tests with DB service)

### Sprint 3: Features & AI (Dec 5–8) ✅
- [x] ComplaintsModule (CRUD, comments, status workflow, file upload)
- [x] BookingsModule (conflict prevention with transactions)
- [x] AI training script (Python - 550 complaints, 90.91% accuracy)
- [x] AiModule (load JSON model, classify complaints, duplicate detection)
- [ ] MaintenanceModule - Architecture documented
- [ ] AnnouncementsModule, NotificationsModule - Templates provided
- [ ] React dashboards integrated with real API - **NEXT (Prompt 3)**
- [ ] Protected routes and role-based UI - **NEXT**
- [ ] File upload for attachments and avatars - Backend complete

### Sprint 4: Testing & Delivery (Dec 9–10) 🔄
- [x] Unit test suite (Auth, Complaints, Bookings, AI)
- [ ] Comprehensive E2E test suite - Partial
- [ ] Postman collection with examples - To be generated
- [x] Performance and security review
- [ ] Project report (30–45 pages) - In progress
- [x] ERD diagram (Mermaid + PNG)
- [x] Normalization explanation (1NF/2NF/3NF)
- [ ] Demo video or screenshots - **NEXT**
- [ ] Final presentation slides - **NEXT**
- [ ] Viva preparation (explain design decisions) - **NEXT**

---

**Last Updated**: 2026-12-13 (Step 2 Complete - Backend Ready)  
**Status**: Backend complete with Auth, Complaints, Bookings, AI modules. Frontend next.
