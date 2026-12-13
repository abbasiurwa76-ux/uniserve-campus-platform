# UniServe: Smart University Campus Services Platform

A unified, role-based web platform where students and staff submit and track campus requests, departments handle them from their own dashboards, and an **AI classifier routes complaints automatically** to the right department.

> Full Stack Lab project, Air University. Submitted to Mr. Abdullah.

## Team

| Reg ID | Name | Main areas |
|--------|------|-----------|
| 242751 | Muhammad Farooq | Backend APIs, AI module, integration |
| 242703 | Urwa Imran | Database, tests, frontend (React dashboards) |

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | React, React Router, Redux Toolkit / Context, Recharts |
| Backend | NestJS (TypeScript), DTOs, ValidationPipe, Guards |
| Database | PostgreSQL + TypeORM |
| Security | JWT, bcrypt, role-based guards |
| AI | TF-IDF + Multinomial Naive Bayes (trained in Python, exported to JSON, loaded by NestJS `AiModule`) |
| Tools | Git/GitHub, GitHub Actions, Postman, Jest |

## Core modules

- Complaints (AI department routing)
- Facility / room booking
- Maintenance requests
- Announcements + notifications
- Campus event booking / registration
- Past papers repository
- Teacher reviews

## Roles

Student, Faculty/Staff, Department Officer, Administrator.

## Repository layout

```
backend/    NestJS API
frontend/   React app
ai/         Python training script, dataset, exported model JSON
docs/       Proposal, requirements, database design, sprint logs
scripts/    Helper scripts (GitHub setup)
.github/    CI workflow, issue and PR templates
```

## Project timeline

| Sprint | Dates | Focus | Log |
|--------|-------|-------|-----|
| 1 | 25 to 29 Nov | Proposal, requirements, ERD, wireframes, repo and CI setup | [sprint-1](docs/sprints/sprint-1.md) |
| 2 | 30 Nov to 4 Dec | Auth, RBAC, database, complaint and booking APIs | [sprint-2](docs/sprints/sprint-2.md) |
| 3 | 5 to 8 Dec | React dashboards, AI module, notifications | [sprint-3](docs/sprints/sprint-3.md) |
| 4 | 9 to 10 Dec | Testing, Postman, report, polish, demo | [sprint-4](docs/sprints/sprint-4.md) |

## Getting started

Setup instructions for each part are added as it is built:
see [backend/README.md](backend/README.md), [frontend/README.md](frontend/README.md), [ai/README.md](ai/README.md).

## Documentation

- [Project proposal (PDF)](docs/proposal/Project_Proposal.pdf)
- [Requirements](docs/requirements.md)
- [Database design](docs/database/entities.md)
- [Team roles and workflow](docs/team-roles.md)
- [Contributing and commit rules](CONTRIBUTING.md)
