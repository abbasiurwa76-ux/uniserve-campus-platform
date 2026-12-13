# UniServe Backend Setup Guide

## ✅ Completed Components

### Infrastructure & Configuration
- [x] TypeScript configuration (strict mode)
- [x] ESLint + Prettier setup
- [x] Jest configuration for unit and E2E tests
- [x] Docker Compose (Postgres + pgAdmin + Backend)
- [x] Environment variable validation with Joi
- [x] Database configuration (TypeORM with migrations)

### Database (3NF Design)
- [x] 13 Entities created with proper relationships:
  - User, Department, Facility
  - Complaint, ComplaintComment, ComplaintStatusHistory
  - Booking, MaintenanceRequest
  - Announcement, Notification, Attachment
  - AuditLog, RefreshToken
- [x] Enums: UserRole, ComplaintStatus, Priority, BookingStatus, MaintenanceStatus
- [x] Initial migration (1702512000000-InitialSchema.ts)
- [x] Comprehensive seed script with 100+ sample records
- [x] Proper constraints: UNIQUE, CHECK, FK with ON DELETE behavior
- [x] Indexes on frequently queried columns

### Common/Shared
- [x] Enums (user roles, statuses, priorities)
- [x] RolesGuard for RBAC
- [x] @Roles() and @CurrentUser() decorators
- [x] AllExceptionsFilter for consistent error responses
- [x] TransformInterceptor for response wrapping
- [x] PaginationDto for list endpoints

## ⏳ To Be Implemented (Priority Order)

### 1. Auth Module (CRITICAL - Sprint 2)
**Files needed:**
- `src/auth/auth.service.ts` - Login, register, JWT tokens, refresh logic
- `src/auth/auth.controller.ts` - POST /register, /login, /refresh, /logout
- `src/auth/dto/` - RegisterDto, LoginDto, RefreshTokenDto
- `src/auth/jwt.strategy.ts` - JWT validation strategy
- `src/auth/local.strategy.ts` - Username/password validation
- `src/auth/jwt-auth.guard.ts` - Protect routes with JWT
- `src/auth/local-auth.guard.ts` - Local auth guard
- **Tests:** `auth.service.spec.ts`, `auth.e2e-spec.ts`

**Key Features:**
- bcrypt password hashing
- JWT access + refresh token rotation
- Password reset (token-based, simulated email)
- Role-based access control integration

### 2. Users Module
**Files needed:**
- `src/users/users.module.ts`
- `src/users/users.service.ts`
- `src/users/users.controller.ts`
- `src/users/dto/` - CreateUserDto, UpdateUserDto, UpdateProfileDto
- **Tests:** `users.service.spec.ts`

**Endpoints:**
- GET /users (admin only, with pagination)
- GET /users/profile (current user)
- PATCH /users/profile
- POST /users (admin creates user)
- PATCH /users/:id (admin updates user)
- PATCH /users/:id/role (admin assigns role)
- DELETE /users/:id (admin soft-delete)

### 3. Departments Module
**Files needed:**
- `src/departments/departments.module.ts`
- `src/departments/departments.service.ts`
- `src/departments/departments.controller.ts`
- `src/departments/dto/` - CreateDepartmentDto, UpdateDepartmentDto

**Endpoints:**
- GET /departments
- GET /departments/:id
- POST /departments (admin)
- PATCH /departments/:id (admin)
- DELETE /departments/:id (admin)

### 4. Facilities Module
**Files needed:**
- `src/facilities/facilities.module.ts`
- `src/facilities/facilities.service.ts`
- `src/facilities/facilities.controller.ts`
- `src/facilities/dto/` - CreateFacilityDto, UpdateFacilityDto

**Endpoints:**
- GET /facilities (with filters: type, building, available)
- GET /facilities/:id
- POST /facilities (admin/officer)
- PATCH /facilities/:id
- DELETE /facilities/:id

### 5. Audit Module
**Files needed:**
- `src/audit/audit.module.ts`
- `src/audit/audit.service.ts`
- `src/audit/audit.interceptor.ts` - Global interceptor to log actions
- `src/audit/audit.controller.ts` (admin view logs)

**Features:**
- Automatically log: login, logout, role changes, status updates, deletions
- Include IP, user agent, metadata
- Admin endpoint to query logs

## Setup Instructions

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your database credentials
```

### 3. Start Database
```bash
docker-compose up -d postgres pgadmin
```

Access pgAdmin at http://localhost:5050
- Email: admin@uniserve.local
- Password: admin

### 4. Run Migrations
```bash
npm run migration:run
```

### 5. Seed Database
```bash
npm run seed
```

**Test Credentials:**
- Admin: admin@uniserve.edu / password123
- Officer: ali.khan@uniserve.edu / password123
- Student: muhammad.farooq@uniserve.edu / password123

### 6. Start Development Server
```bash
npm run start:dev
```

API will be available at: http://localhost:3000/api
Swagger docs: http://localhost:3000/api/docs

### 7. Run Tests
```bash
npm test                # Unit tests
npm run test:e2e        # E2E tests
npm run test:cov        # Coverage report
```

### 8. Lint & Format
```bash
npm run lint            # Check code
npm run format          # Format code
```

## Project Structure

```
backend/
├── src/
│   ├── auth/              # Authentication module
│   ├── users/             # User management
│   ├── departments/       # Departments CRUD
│   ├── facilities/        # Facilities CRUD
│   ├── audit/             # Audit logging
│   ├── common/
│   │   ├── decorators/    # @Roles(), @CurrentUser()
│   │   ├── guards/        # RolesGuard, JwtAuthGuard
│   │   ├── filters/       # AllExceptionsFilter
│   │   ├── interceptors/  # TransformInterceptor, AuditInterceptor
│   │   ├── dto/           # PaginationDto
│   │   └── enums/         # UserRole, ComplaintStatus, etc.
│   ├── config/            # App, DB, JWT config
│   ├── database/
│   │   ├── entities/      # TypeORM entities (13 entities)
│   │   ├── migrations/    # Database migrations
│   │   ├── seeds/         # Seed script
│   │   └── data-source.ts # TypeORM DataSource
│   ├── app.module.ts      # Root module
│   └── main.ts            # Bootstrap
├── test/                  # E2E tests
├── docker-compose.yml     # Postgres + pgAdmin
├── Dockerfile            # Production build
├── .env.example          # Environment template
└── package.json          # Dependencies & scripts
```

## Database Schema Overview

### Core Tables
- **users**: Authentication & profiles (4 roles: STUDENT, FACULTY, DEPARTMENT_OFFICER, ADMIN)
- **departments**: Campus departments (IT, Maintenance, etc.)
- **facilities**: Bookable spaces (labs, halls, classrooms)

### Complaint System
- **complaints**: User-submitted issues with AI classification
- **complaint_comments**: Discussion threads
- **complaint_status_history**: Audit trail of status changes

### Booking System
- **bookings**: Facility reservations with conflict prevention (CHECK constraint)

### Maintenance
- **maintenance_requests**: Facility repair requests

### Communication
- **announcements**: Targeted broadcasts (by role or department)
- **notifications**: In-app alerts

### Supporting
- **attachments**: Files for complaints and maintenance
- **audit_logs**: System-wide action logging
- **refresh_tokens**: JWT refresh token rotation

## Next Steps for Sprint 2

1. **Implement Auth Module** (highest priority)
   - Register, login, JWT strategy
   - Refresh token rotation
   - Password reset flow
   - Unit + E2E tests

2. **Implement Users Module**
   - Profile management
   - Admin CRUD
   - Role assignment

3. **Implement Departments + Facilities**
   - Basic CRUD operations
   - Used by other modules

4. **Implement Audit Module**
   - Global interceptor for logging
   - Admin log viewer

5. **Update CI Pipeline**
   - Add Postgres service to GitHub Actions
   - Run migrations before tests
   - Upload coverage reports

6. **Write Tests**
   - AuthService unit tests
   - RolesGuard unit tests
   - E2E tests for auth flows
   - E2E tests for protected routes

## Troubleshooting

### Migration Issues
```bash
# Drop schema and re-run
npm run schema:drop
npm run migration:run
npm run seed
```

### TypeORM CLI Issues
```bash
# Generate new migration
npm run typeorm -- migration:generate src/database/migrations/MigrationName -d src/database/data-source.ts

# Create empty migration
npm run typeorm -- migration:create src/database/migrations/MigrationName
```

### Database Connection
Check `.env` file matches docker-compose.yml credentials.

## Resources

- [NestJS Documentation](https://docs.nestjs.com)
- [TypeORM Documentation](https://typeorm.io)
- [Passport JWT](http://www.passportjs.org/packages/passport-jwt/)
- [Class Validator](https://github.com/typestack/class-validator)

---

**Status**: Foundation complete ✅ | Auth & modules in progress 🔄
**Last Updated**: 2026-12-13
