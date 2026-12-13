# Quick Command Reference

## Development Workflow

### Start Everything
```bash
# 1. Start database
docker-compose up -d postgres pgadmin

# 2. Run migrations
npm run migration:run

# 3. Seed data (optional, first time only)
npm run seed

# 4. Start dev server
npm run start:dev
```

### Stop Everything
```bash
# Stop dev server: Ctrl+C

# Stop database
docker-compose down

# Remove all data (⚠️ destructive)
docker-compose down -v
```

## Database Commands

### Migrations
```bash
# Run pending migrations
npm run migration:run

# Revert last migration
npm run migration:revert

# Generate migration from entity changes
npm run migration:generate -- src/database/migrations/MigrationName

# Create empty migration
npm run migration:create -- src/database/migrations/MigrationName

# Drop entire schema (⚠️ destructive)
npm run schema:drop
```

### Seed Data
```bash
# Populate with sample data
npm run seed

# Reset and re-seed
npm run schema:drop && npm run migration:run && npm run seed
```

## Testing

```bash
# Run all unit tests
npm test

# Run tests in watch mode
npm run test:watch

# Run E2E tests
npm run test:e2e

# Generate coverage report
npm run test:cov

# Run specific test file
npm test -- auth.service.spec.ts

# Debug tests
npm run test:debug
```

## Code Quality

```bash
# Lint all files
npm run lint

# Format all files
npm run format

# Check TypeScript types
npx tsc --noEmit
```

## Build & Run

```bash
# Build for production
npm run build

# Run production build
npm run start:prod

# Debug mode
npm run start:debug
```

## Docker

```bash
# Start all services (Postgres + pgAdmin + Backend)
docker-compose up

# Start in background
docker-compose up -d

# View logs
docker-compose logs -f backend

# Restart a service
docker-compose restart postgres

# Rebuild backend image
docker-compose build backend

# Remove containers and volumes
docker-compose down -v

# Access database directly
docker exec -it uniserve-postgres psql -U uniserve -d uniserve_db
```

## Git Workflow

```bash
# Create feature branch
git checkout -b feature/s2-auth-module

# Check status
git status

# Stage changes
git add src/auth/

# Commit with conventional format
git commit -m "feat(auth): implement JWT authentication"

# Push to remote
git push -u origin feature/s2-auth-module

# Create PR (use GitHub CLI or web UI)
gh pr create --title "feat: Auth module" --body "Implements JWT auth"
```

## Useful Database Queries

### Inside container
```bash
docker exec -it uniserve-postgres psql -U uniserve -d uniserve_db
```

### SQL Commands
```sql
-- List all tables
\dt

-- Describe table
\d users

-- Count records
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM complaints;

-- Check user roles
SELECT name, email, role FROM users;

-- View recent complaints
SELECT title, status, created_at FROM complaints ORDER BY created_at DESC LIMIT 10;

-- Check FK relationships
SELECT conname, conrelid::regclass AS table_name, confrelid::regclass AS referenced_table
FROM pg_constraint WHERE contype = 'f';
```

## pgAdmin Access

**URL**: http://localhost:5050  
**Email**: admin@uniserve.local  
**Password**: admin

**Add Server**:
- Name: UniServe Local
- Host: postgres
- Port: 5432
- Database: uniserve_db
- Username: uniserve
- Password: uniserve_dev_2026

## Troubleshooting

### Port Already in Use
```bash
# Find process using port 3000
lsof -i :3000
netstat -ano | findstr :3000  # Windows

# Kill process
kill -9 <PID>
taskkill /PID <PID> /F  # Windows
```

### Database Connection Failed
```bash
# Check if Postgres is running
docker ps

# Check logs
docker-compose logs postgres

# Restart database
docker-compose restart postgres
```

### Migration Errors
```bash
# Reset database
npm run schema:drop
npm run migration:run
npm run seed
```

### Module Not Found
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

### TypeScript Compilation Errors
```bash
# Clean build
rm -rf dist
npm run build
```

## Development Tips

### Hot Reload Not Working?
```bash
# Restart dev server
# Or use --watch flag explicitly
npm run start:dev -- --watch
```

### Generate Module/Controller/Service
```bash
# Generate module
nest g module users

# Generate controller
nest g controller users

# Generate service
nest g service users

# Generate complete CRUD resource
nest g resource users
```

### Check Package Versions
```bash
npm list @nestjs/core
npm list typeorm
npm outdated
```

### Update Dependencies
```bash
# Check for updates
npm outdated

# Update specific package
npm update @nestjs/core

# Update all (careful!)
npm update
```

## Production Deployment (Placeholder)

```bash
# Build Docker image
docker build -t uniserve-backend .

# Run container
docker run -p 3000:3000 --env-file .env uniserve-backend

# With Docker Compose
docker-compose -f docker-compose.prod.yml up -d
```

## Environment Variables

### Required for Development
```env
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=uniserve
DATABASE_PASSWORD=uniserve_dev_2026
DATABASE_NAME=uniserve_db
JWT_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret
```

### Copy from Example
```bash
cp .env.example .env
```

## API Testing (After Auth Implemented)

### cURL Examples
```bash
# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@uni.edu","password":"pass123"}'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@uniserve.edu","password":"password123"}'

# Access protected route
curl http://localhost:3000/api/users/profile \
  -H "Authorization: Bearer <token>"
```

### Postman Collection
(Will be created in Sprint 4)

## Logs & Monitoring

### View Application Logs
```bash
# Dev mode (stdout)
npm run start:dev

# Docker logs
docker-compose logs -f backend

# Tail logs
docker-compose logs -f --tail=100 backend
```

### Database Query Logs
Enable in `.env`:
```env
DATABASE_LOGGING=true
```

---

**Quick Start Reminder**:
1. `docker-compose up -d postgres`
2. `npm run migration:run`
3. `npm run seed`
4. `npm run start:dev`
5. Open http://localhost:3000/api/docs
