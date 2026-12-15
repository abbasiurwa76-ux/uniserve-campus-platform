# Database Normalization Explanation

The UniServe database is designed following **Third Normal Form (3NF)** to ensure data integrity, minimize redundancy, and optimize query performance.

## Normalization Levels Applied

### 1NF (First Normal Form)

**Rule**: Each table cell must contain a single (atomic) value, and each record must be unique.

**Example - User Table**:

**❌ Violation** (unnormalized):
| id | name | emails | roles |
|----|------|--------|-------|
| 1  | Ali  | ali@uni.edu, ali@gmail.com | STUDENT, FACULTY |

**✅ Compliant** (1NF):
| id | name | email | role |
|----|------|-------|------|
| 1  | Ali  | ali@uni.edu | STUDENT |

- Each column contains only atomic values
- Each user has exactly one email (enforced by UNIQUE constraint)
- Each user has exactly one role (using ENUM type)
- Primary key (UUID) ensures uniqueness

**Application in Schema**:
- No multi-valued columns (e.g., amenities stored as text, not array)
- Each entity has a primary key (UUID)
- All columns contain atomic values

---

### 2NF (Second Normal Form)

**Rule**: Must be in 1NF, and all non-key attributes must depend on the entire primary key (eliminates partial dependencies).

**Example - Complaint Table**:

**❌ Violation** (not in 2NF):
Imagine if we had a composite key (complaint_id, department_id) and stored department details:

| complaint_id | department_id | title | department_name | department_email |
|--------------|---------------|-------|-----------------|------------------|
| c1           | d1            | WiFi  | IT Dept         | it@uni.edu       |
| c2           | d1            | Power | IT Dept         | it@uni.edu       |

**Problem**: `department_name` and `department_email` depend only on `department_id`, not on the full key.

**✅ Compliant** (2NF):

**complaints table**:
| id (PK) | title | department_id (FK) |
|---------|-------|--------------------|
| c1      | WiFi  | d1                 |
| c2      | Power | d1                 |

**departments table**:
| id (PK) | name    | email      |
|---------|---------|------------|
| d1      | IT Dept | it@uni.edu |

**Application in Schema**:
- Separated `Department` entity from `User` and `Complaint`
- Each complaint references department via foreign key
- Department details stored once in `departments` table

---

### 3NF (Third Normal Form)

**Rule**: Must be in 2NF, and no transitive dependencies (non-key attributes must not depend on other non-key attributes).

**Example - Complaint Status History**:

**❌ Violation** (transitive dependency):
| id | complaint_id | new_status | status_description |
|----|--------------|------------|--------------------|
| 1  | c1           | RESOLVED   | Issue fixed        |
| 2  | c2           | RESOLVED   | Issue fixed        |
| 3  | c3           | ASSIGNED   | Officer assigned   |

**Problem**: `status_description` depends on `new_status`, which is not the primary key.

**✅ Compliant** (3NF):

**complaint_status_history table**:
| id (PK) | complaint_id (FK) | new_status (ENUM) | notes |
|---------|-------------------|-------------------|-------|
| 1       | c1                | RESOLVED          | Fixed by Ali |
| 2       | c2                | RESOLVED          | Fixed by Sara |

The status descriptions are defined in the application layer (ENUM type), not stored redundantly.

**Another Example - User & Department**:

**❌ Violation**:
| user_id | name | department_id | department_name | department_email |
|---------|------|---------------|-----------------|------------------|
| u1      | Ali  | d1            | IT Dept         | it@uni.edu       |
| u2      | Sara | d1            | IT Dept         | it@uni.edu       |

`department_name` and `department_email` transitively depend on `department_id` through the user table.

**✅ Compliant** (3NF):

**users table**:
| id (PK) | name | department_id (FK) |
|---------|------|--------------------|
| u1      | Ali  | d1                 |
| u2      | Sara | d1                 |

**departments table**:
| id (PK) | name    | email      |
|---------|---------|------------|
| d1      | IT Dept | it@uni.edu |

**Application in Schema**:
- User stores only `department_id`, not department details
- Complaint stores only `department_id`, not department name
- Facility amenities stored as denormalized text (acceptable for rarely-updated data)

---

## Practical Examples from UniServe Schema

### Example 1: Booking System

**Entities**: User, Facility, Booking

**Why separate tables?**
- **1NF**: Each booking has a single user, single facility, single time slot
- **2NF**: Facility details (name, capacity) don't depend on booking, so stored in `facilities`
- **3NF**: User details (name, email) don't depend on booking, so stored in `users`

**Result**: Three tables with foreign keys, no redundancy.

---

### Example 2: Complaint with AI Classification

**Fields in complaints**:
- `predicted_department` (string): AI-suggested department name
- `department_id` (FK): Actual assigned department
- `ai_confidence` (float): Confidence score

**Why store both?**
- `predicted_department` is **immutable historical data** (what AI predicted at submission)
- `department_id` can change (manual triage or reassignment)
- Storing prediction allows audit and AI model evaluation without redundancy in the department table

**3NF Compliance**: `predicted_department` is a denormalized snapshot for analysis, not a transitive dependency.

---

### Example 3: Attachments

**❌ Bad Design** (storing file data in complaint):
| complaint_id | title | file1_name | file1_path | file2_name | file2_path |
|--------------|-------|------------|------------|------------|------------|
| c1           | WiFi  | img1.jpg   | /files/1   | doc1.pdf   | /files/2   |

**Problem**: Multi-valued attribute (violates 1NF).

**✅ Good Design** (separate attachments table):

**complaints**:
| id (PK) | title |
|---------|-------|
| c1      | WiFi  |

**attachments**:
| id (PK) | complaint_id (FK) | file_name | file_path |
|---------|-------------------|-----------|-----------|
| a1      | c1                | img1.jpg  | /files/1  |
| a2      | c1                | doc1.pdf  | /files/2  |

**3NF Compliance**: Each attachment is independent, file details don't depend on other attachments.

---

## Constraints Enforcing Normalization

1. **Primary Keys (UUID)**: Ensure uniqueness and proper referencing
2. **Foreign Keys**: Enforce referential integrity (no orphaned records)
3. **UNIQUE Constraints**: Prevent duplicate emails, tokens
4. **CHECK Constraints**: Validate data ranges (e.g., `end_time > start_time`)
5. **NOT NULL**: Ensure required fields
6. **ENUM Types**: Prevent invalid status values, centralize domain logic

---

## Trade-offs and Denormalization

While we follow 3NF, some intentional denormalizations exist:

1. **`complaints.predicted_department`**: Stores AI suggestion for historical analysis
2. **`facilities.amenities`**: Comma-separated text instead of junction table (rarely queried individually)
3. **`audit_logs.user_email`**: Snapshot for auditing, even if user email changes

**Justification**: These denormalizations improve read performance and analytical queries without causing update anomalies, as they store historical or rarely-changing data.

---

## Benefits of Our Normalized Design

1. **No Update Anomalies**: Change department name once in `departments`, reflects everywhere
2. **No Insertion Anomalies**: Can create users without complaints, facilities without bookings
3. **No Deletion Anomalies**: Deleting a user doesn't lose department data (FK ON DELETE SET NULL)
4. **Data Integrity**: Foreign keys prevent orphaned records
5. **Storage Efficiency**: No redundant department or user data across tables
6. **Query Flexibility**: Easy joins for complex queries

---

## Verification Queries

**Check no redundant department data**:
```sql
SELECT u.name, d.name AS dept_name, d.email 
FROM users u 
LEFT JOIN departments d ON u.department_id = d.id
-- Department details fetched via join, not stored in users
```

**Check transitive dependencies removed**:
```sql
SELECT c.title, d.name AS assigned_dept 
FROM complaints c 
LEFT JOIN departments d ON c.department_id = d.id
-- Department name derived from FK, not stored in complaints
```

---

**Conclusion**: The UniServe database adheres to 3NF, ensuring data consistency, minimizing redundancy, and enabling efficient queries. All design decisions are documented and justified for the viva defense.
