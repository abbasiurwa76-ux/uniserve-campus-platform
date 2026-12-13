# Database Design (PostgreSQL + TypeORM)

**13 entities** in Third Normal Form (3NF) with proper relationships, constraints, and indexes.

## Entity Overview

| Entity | Purpose | Key Relationships |
|--------|---------|-------------------|
| **User** | Authentication & profiles | belongs to Department, submits Complaints, creates Bookings |
| **Department** | Campus departments | has many Officers (Users), receives Complaints |
| **Complaint** | User-submitted issues | submitted by User, assigned to Department/User, has Comments/History |
| **ComplaintComment** | Discussion on complaints | belongs to Complaint, written by User |
| **ComplaintStatusHistory** | Audit trail of status changes | belongs to Complaint, changed by User |
| **Facility** | Bookable spaces | has Bookings, has MaintenanceRequests |
| **Booking** | Facility reservations | by User, for Facility |
| **MaintenanceRequest** | Repair requests | for Facility, by User, assigned to User |
| **Announcement** | Targeted broadcasts | created by User, targeted by role/department |
| **Notification** | In-app alerts | belongs to User |
| **Attachment** | File uploads | linked to Complaint or MaintenanceRequest |
| **AuditLog** | System-wide action logging | tracks user actions |
| **RefreshToken** | JWT token rotation | belongs to User |

## Key Design Features

### Constraints
- **Primary Keys**: UUID for all entities
- **Foreign Keys**: with ON DELETE behavior (CASCADE, SET NULL, RESTRICT)
- **Unique Constraints**: email, registration_id, token
- **Check Constraints**: 
  - `booking.end_time > booking.start_time`
  - Future: rating 1-5 (when feedback added)

### Indexes
- `complaints`: (status, priority), (submitted_by_id), (department_id)
- `bookings`: (facility_id, start_time, end_time), (user_id)
- `maintenance_requests`: (status), (facility_id)
- `notifications`: (user_id, is_read)
- `audit_logs`: (user_id), (action), (created_at)
- `refresh_tokens`: (token) UNIQUE, (user_id)

### Enums
- **UserRole**: STUDENT, FACULTY, DEPARTMENT_OFFICER, ADMIN
- **ComplaintStatus**: SUBMITTED, ASSIGNED, IN_PROGRESS, RESOLVED, CLOSED
- **Priority**: LOW, MEDIUM, HIGH, URGENT
- **BookingStatus**: PENDING, APPROVED, REJECTED, CANCELLED, COMPLETED
- **MaintenanceStatus**: REPORTED, ASSIGNED, IN_PROGRESS, COMPLETED, CANCELLED

### Timestamps
All entities have `created_at` and `updated_at` (where applicable).

## Normalization

The schema follows **Third Normal Form (3NF)**:
- **1NF**: All columns contain atomic values
- **2NF**: No partial dependencies (all non-key attributes depend on entire primary key)
- **3NF**: No transitive dependencies (non-key attributes don't depend on other non-key attributes)

See [normalization.md](./normalization.md) for detailed examples and justification.

## Entity Relationship Diagram

See [erd.mmd](./erd.mmd) for Mermaid diagram.

**Visual ERD**: Generate PNG with:
```bash
npx @mermaid-js/mermaid-cli -i docs/database/erd.mmd -o docs/database/erd.png
```

## Migration

Initial schema created by migration: `1702512000000-InitialSchema.ts`

**Run migrations**:
```bash
cd backend
npm run migration:run
```

**Generate new migration** after entity changes:
```bash
npm run migration:generate -- src/database/migrations/MigrationName
```

## Seed Data

Sample data includes:
- 5 departments (IT, Maintenance, Administration, Transport, Security)
- 15+ users (1 admin, 3 officers, 2 faculty, 9+ students)
- 20+ facilities (labs, classrooms, halls, sports, library, meeting rooms)
- 120+ complaints (across all statuses, departments, priorities, spanning 90 days)
- 30 bookings (past and future)
- 25 maintenance requests

**Run seed**:
```bash
cd backend
npm run seed
```

**Test credentials**:
- Admin: admin@uniserve.edu / password123
- Officer: ali.khan@uniserve.edu / password123
- Student: muhammad.farooq@uniserve.edu / password123

## Database Transactions

**Booking Creation**: Checks for time conflicts within a transaction
**Complaint Assignment**: Updates status history atomically
**User Deletion**: Cascades or sets null based on FK constraints

## Future Enhancements (Optional Entities)

If time permits in Sprints 3-4:
- **LostItem** + **ClaimRequest**: Lost & Found system
- **Event** + **EventRegistration**: Campus events with QR check-in
- **TransportRequest**: Campus shuttle booking
- **Feedback**: Rate resolved requests (with CHECK rating 1-5)
- **FaqArticle**: Knowledge base
- **SlaPolicy**: Response/resolution deadlines by department and priority

---

**Schema Status**: Complete ✅  
**Migration**: Created ✅  
**Seed Data**: 100+ records ✅  
**Normalization**: 3NF with documentation ✅  
**ERD**: Mermaid diagram ✅
