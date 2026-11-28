#!/usr/bin/env bash
# Creates labels, milestones and starter issues using the GitHub CLI (gh).
# Run once from the repo root after `gh auth login` and pushing the repo.
set -e
REPO=$(gh repo view --json nameWithOwner -q .nameWithOwner)

gh label create user-story --color 0E8A16 --force
gh label create backend --color 1D76DB --force
gh label create frontend --color 5319E7 --force
gh label create database --color FBCA04 --force
gh label create ai --color D93F0B --force
gh label create docs --color 0075CA --force
gh label create testing --color C2E0C6 --force

mk_ms(){ gh api repos/$REPO/milestones -f title="$1" -f due_on="$2" -f description="$3" >/dev/null; }
mk_ms "Sprint 1" "2026-11-29T23:59:00Z" "Proposal, requirements, ERD, wireframes, repo and CI"
mk_ms "Sprint 2" "2026-12-04T23:59:00Z" "Auth, RBAC, database, complaint and booking APIs"
mk_ms "Sprint 3" "2026-12-08T23:59:00Z" "React dashboards, AI module, notifications"
mk_ms "Sprint 4" "2026-12-10T23:59:00Z" "Testing, Postman, report, polish, demo"

issue(){ gh issue create --title "$1" --label "$2" --milestone "$3" --body "$4"; }

issue "Create ERD for 12 core entities" "database,docs" "Sprint 1" "Draw the ERD and save to docs/database/erd.png"
issue "Design wireframes for main screens" "frontend,docs" "Sprint 1" "Login, student dashboard, complaint form, officer dashboard, admin dashboard"
issue "Initialise NestJS backend" "backend" "Sprint 1" "Project skeleton, env example, Postgres connection"
issue "Initialise React frontend" "frontend" "Sprint 1" "Project skeleton, router, folder structure"
issue "TypeORM entities for all core tables" "database" "Sprint 2" "All 12 entities with constraints"
issue "Migrations and seed data" "database" "Sprint 2" "Departments, roles, facilities"
issue "Jest unit tests for services" "testing" "Sprint 2" "Cover auth, complaints, booking services"
issue "Auth module with JWT and RBAC" "backend" "Sprint 2" "FR-01, FR-02, NFR-02"
issue "Complaint APIs" "backend" "Sprint 2" "FR-04, FR-06, FR-07"
issue "Facility booking with conflict check" "backend" "Sprint 2" "FR-08"
issue "Auth pages and protected routes" "frontend" "Sprint 3" "Login, register, role-based routes"
issue "Student and staff dashboard" "frontend" "Sprint 3" "Submit and track complaints, bookings"
issue "Department officer dashboard" "frontend" "Sprint 3" "Assigned items, status updates"
issue "Admin dashboard with charts and triage" "frontend" "Sprint 3" "FR-13, FR-14"
issue "Dataset and training script" "ai" "Sprint 3" "300 to 500 labelled complaints, evaluation"
issue "NestJS AiModule" "ai,backend" "Sprint 3" "FR-05, low-confidence goes to triage"
issue "Notifications service" "backend" "Sprint 3" "FR-11"
issue "Functional test cases and Postman collection" "testing" "Sprint 4" "Section 14 of proposal"
issue "Final report and demo preparation" "docs" "Sprint 4" "Report, slides, demo script"
echo "Done. Now create a Project board in the GitHub UI and add these issues."
