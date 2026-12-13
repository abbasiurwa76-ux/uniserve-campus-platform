# UniServe Backend (NestJS)

REST API for UniServe Smart Campus Platform.

**Team**: Muhammad Farooq (242751) - Backend Lead | Urwa Imran (242703) - Database & Testing

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env

# 3. Start database
docker-compose up -d postgres

# 4. Run migrations
npm run migration:run

# 5. Seed database
npm run seed

# 6. Start development server
npm run start:dev
```

**API**: http://localhost:3000/api  
**Swagger Docs**: http://localhost:3000/api/docs  
**pgAdmin**: http://localhost:5050 (admin@uniserve.local / admin)

## Test Credentials

After seeding:
- **Admin**: admin@uniserve.edu / password123
- **Officer**: ali.khan@uniserve.edu / password123
- **Student**: muhammad.farooq@uniserve.edu / password123

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run start:dev` | Start dev server with hot reload |
| `npm run build` | Build for production |
| `npm run start:prod` | Run production build |
| `npm test` | Run unit tests |
| `npm run test:e2e` | Run E2E tests |
| `npm run test:cov` | Generate coverage report |
| `npm run lint` | Lint code |
| `npm run format` | Format code with Prettier |
| `npm run migration:generate` | Generate new migration from entities |
| `npm run migration:run` | Run pending migrations |
| `npm run migration:revert` | Revert last migration |
| `npm run seed` | Populate database with sample data |

## Tech Stack

- **Framework**: NestJS 12
- **Language**: TypeScript (strict mode)
- **Database**: PostgreSQL 16 + TypeORM
- **Authentication**: JWT (Passport)
- **Validation**: class-validator + class-transformer
- **Documentation**: Swagger/OpenAPI
- **Testing**: Jest + Supertest
- **Security**: Helmet, bcrypt, throttler

## Project Structure

```
src/
├── auth/              # JWT authentication & authorization
├── users/             # User management (CRUD, profiles, roles)
├── departments/       # Campus departments
├── facilities/        # Bookable facilities
├── audit/             # System-wide action logging
├── common/
│   ├── guards/        # RolesGuard, JwtAuthGuard
│   ├── decorators/    # @Roles(), @CurrentUser()
│   ├── filters/       # Exception handling
│   ├── interceptors/  # Response transformation, logging
│   ├── dto/           # Shared DTOs (pagination, etc.)
│   └── enums/         # Enums (roles, statuses)
├── config/            # App, database, JWT config
├── database/
│   ├── entities/      # TypeORM entities (13 entities)
│   ├── migrations/    # Database migrations
│   └── seeds/         # Seed data
├── app.module.ts      # Root module
└── main.ts            # Bootstrap
```

## Database

**13 Entities** in 3NF:
- Core: User, Department, Facility
- Complaints: Complaint, ComplaintComment, ComplaintStatusHistory
- Booking: Booking (with conflict prevention)
- Maintenance: MaintenanceRequest, Attachment
- Communication: Announcement, Notification
- Security: RefreshToken, AuditLog

**Key Features**:
- UUID primary keys
- Foreign keys with proper ON DELETE behavior
- CHECK constraints (booking time validation, rating 1-5)
- Indexes on frequently queried columns
- Proper normalization (1NF, 2NF, 3NF)

See [DATABASE.md](../docs/database/) for ERD and schema details.

## Development Workflow

1. **Create feature branch**: `git checkout -b feature/s2-auth-module`
2. **Make changes**: implement feature with tests
3. **Run linter**: `npm run lint`
4. **Run tests**: `npm test`
5. **Commit**: use conventional commits (`feat(auth): add JWT refresh`)
6. **Push & PR**: create PR to `develop`

## Testing

```bash
# Unit tests for services and guards
npm test

# E2E tests for API endpoints
npm run test:e2e

# Coverage report
npm run test:cov
```

**Test Requirements**:
- Unit tests for all services
- E2E tests for critical flows (auth, RBAC, booking conflicts)
- Minimum 70% code coverage

## Docker

**Development**:
```bash
docker-compose up
```

Starts:
- PostgreSQL 16 (port 5432)
- pgAdmin 4 (port 5050)
- Backend (port 3000) - hot reload enabled

**Production Build**:
```bash
docker build -t uniserve-backend .
docker run -p 3000:3000 uniserve-backend
```

## Environment Variables

Required variables (see `.env.example`):
- `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`
- `JWT_SECRET`, `JWT_REFRESH_SECRET`
- `CORS_ORIGIN`

## API Documentation

Swagger documentation available at `/api/docs` when server is running.

**Main Endpoints** (planned):
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - Login (returns JWT)
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/users/profile` - Current user profile
- `GET /api/departments` - List departments
- `GET /api/facilities` - List facilities (filterable)

## Security

- Passwords hashed with bcrypt (10 rounds)
- JWT authentication (access + refresh tokens)
- Role-based access control (RBAC)
- Request validation (class-validator)
- Rate limiting (throttler)
- Helmet security headers
- SQL injection prevention (TypeORM parameterized queries)

## Contributing

See [CONTRIBUTING.md](../CONTRIBUTING.md) for:
- Branching strategy
- Commit conventions
- PR process
- Code style guide

## Troubleshooting

**Database connection failed:**
- Check Docker containers are running: `docker ps`
- Verify `.env` credentials match `docker-compose.yml`

**Migration errors:**
- Drop and recreate: `npm run schema:drop && npm run migration:run`

**TypeORM CLI not working:**
- Ensure `ts-node` is installed
- Check `typeorm` script in `package.json`

**Tests failing:**
- Ensure test database is clean
- Check environment variables in test config

## Resources

- [NestJS Docs](https://docs.nestjs.com)
- [TypeORM Docs](https://typeorm.io)
- [Project Requirements](../docs/requirements.md)
- [Sprint Progress](../docs/sprints/)

---

**Status**: Foundation ✅ | Auth Module 🔄 | Full API ⏳  
**Next Sprint**: Complete Auth, Users, Departments, Facilities, Audit modules + tests
