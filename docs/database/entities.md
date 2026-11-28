# Database design (PostgreSQL + TypeORM)

12 core entities, 3NF, primary/foreign keys, unique and check constraints. Booking creation and complaint assignment use transactions.

| Entity | Purpose and main relationships |
|--------|-------------------------------|
| User | Account, role, department link; submits complaints, bookings, requests |
| Department | Campus departments; has many officers, receives complaints |
| Complaint | Title, description, predicted department, confidence, status, priority |
| ComplaintComment | Comments on a complaint (Complaint, User) |
| ComplaintStatusHistory | Every status change with user and time |
| Facility | Rooms, labs, halls with capacity and type |
| Booking | User books a Facility for a time slot; conflict-checked |
| MaintenanceRequest | Issue linked to Facility, requester, assigned officer |
| Announcement | Targeted at department or role; created by a User |
| Notification | Alerts to a User with read status |
| Attachment | Files linked to complaints or maintenance requests |
| AuditLog | Who did what and when |

Optional if time allows: LostItem, Event, TransportRequest.

> The ERD diagram will be added here as `erd.png` during Sprint 1.
