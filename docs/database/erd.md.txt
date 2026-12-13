# Entity Relationship Diagram

```mermaid
erDiagram
    DEPARTMENT ||--o{ USER : "has officers"
    DEPARTMENT ||--o{ COMPLAINT : "receives"
    DEPARTMENT ||--o{ ANNOUNCEMENT : "targeted by"
    USER ||--o{ COMPLAINT : submits
    USER ||--o{ COMPLAINT_COMMENT : writes
    USER ||--o{ COMPLAINT_STATUS_HISTORY : changes
    USER ||--o{ BOOKING : makes
    USER ||--o{ MAINTENANCE_REQUEST : reports
    USER ||--o{ ANNOUNCEMENT : creates
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ ATTACHMENT : uploads
    USER ||--o{ AUDIT_LOG : performs
    COMPLAINT ||--o{ COMPLAINT_COMMENT : has
    COMPLAINT ||--o{ COMPLAINT_STATUS_HISTORY : tracks
    COMPLAINT ||--o{ ATTACHMENT : has
    FACILITY ||--o{ BOOKING : booked_in
    FACILITY ||--o{ MAINTENANCE_REQUEST : needs
    MAINTENANCE_REQUEST ||--o{ ATTACHMENT : has

    DEPARTMENT {
        int id PK
        string name UK
        string description
    }
    USER {
        int id PK
        string reg_id UK
        string name
        string email UK
        string password_hash
        enum role
        int department_id FK
        bool is_active
        timestamp created_at
    }
    COMPLAINT {
        int id PK
        string title
        text description
        enum status
        enum priority
        int user_id FK
        int predicted_department_id FK
        float confidence
        enum routed_by
        int assigned_officer_id FK
        timestamp created_at
        timestamp resolved_at
    }
    COMPLAINT_COMMENT {
        int id PK
        int complaint_id FK
        int user_id FK
        text body
        timestamp created_at
    }
    COMPLAINT_STATUS_HISTORY {
        int id PK
        int complaint_id FK
        int changed_by FK
        enum old_status
        enum new_status
        timestamp changed_at
    }
    FACILITY {
        int id PK
        string name UK
        enum type
        int capacity
        string location
        bool is_active
    }
    BOOKING {
        int id PK
        int facility_id FK
        int user_id FK
        timestamp start_time
        timestamp end_time
        string purpose
        enum status
        int approved_by FK
    }
    MAINTENANCE_REQUEST {
        int id PK
        int facility_id FK
        int requester_id FK
        int assigned_officer_id FK
        string title
        text description
        enum status
        enum priority
        timestamp created_at
    }
    ANNOUNCEMENT {
        int id PK
        string title
        text body
        int created_by FK
        int target_department_id FK
        enum target_role
        timestamp created_at
    }
    NOTIFICATION {
        int id PK
        int user_id FK
        string type
        string message
        bool is_read
        timestamp created_at
    }
    ATTACHMENT {
        int id PK
        string file_name
        string file_path
        string mime_type
        int size_bytes
        int uploaded_by FK
        int complaint_id FK
        int maintenance_request_id FK
    }
    AUDIT_LOG {
        int id PK
        int user_id FK
        string action
        string entity_type
        int entity_id
        json details
        timestamp created_at
    }
```