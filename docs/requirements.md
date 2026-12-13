# Requirements

## Functional

| ID | Requirement | Description |
|----|-------------|-------------|
| FR-01 | User registration | Name, email, registration ID, password |
| FR-02 | Login and logout | JWT authentication |
| FR-03 | Profile management | View and update profile |
| FR-04 | Complaint submission | Text plus optional image/file attachments |
| FR-05 | AI routing | Predict department and confidence score |
| FR-06 | Status workflow | Submitted, Assigned, In Progress, Resolved, Closed |
| FR-07 | Comments and history | Stored with timestamps |
| FR-08 | Facility booking | System prevents time conflicts |
| FR-09 | Maintenance requests | Users report; officers assign and update |
| FR-10 | Announcements | Targeted by department or role |
| FR-11 | Notifications | In-app and email on status changes |
| FR-12 | Search and filtering | Search, filter, sort, paginate lists |
| FR-13 | Analytics | Admin charts and exportable PDF reports |
| FR-14 | Admin management | Users, roles, departments, facilities, manual triage |
| FR-15 | Past papers | Faculty upload; students browse/filter by course/semester/year |
| FR-16 | Teacher reviews | Students submit ratings/comments; summary averages by teacher |
| FR-17 | Event booking | Create campus events; students register/cancel; capacity/waitlist |

## Non-functional

- NFR-01 Performance: normal API requests respond in about 500 ms
- NFR-02 Security: hashed passwords, protected endpoints and routes, validated input
- NFR-03 Usability: responsive, accessible forms
- NFR-04 Maintainability: modular NestJS design
- NFR-05 Reliability: transactions and constraints

Source: [Project proposal](proposal/Project_Proposal.pdf), section 7.
