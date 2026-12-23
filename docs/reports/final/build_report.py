#!/usr/bin/env python3
"""Build the UniServe final report and viva guide.

One content source, three outputs (all in this folder):
  FINAL_REPORT.md                        readable on GitHub
  VIVA_PREPARATION.md                    the viva guide on its own
  UniServe_Final_Report_CS301L.docx      the submission copy, with screenshots and diagrams

Run from the repository root:
  python docs/reports/final/diagrams.py      # redraw diagrams (optional)
  python docs/reports/final/build_report.py
"""

from __future__ import annotations

import os
import re
from datetime import date

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

HERE = os.path.dirname(os.path.abspath(__file__))
TODAY = date.today().strftime("%d %B %Y")

# --------------------------------------------------------------------------------------
# Content model: a list of blocks.  ("h1", text) ("h2", text) ("h3", text) ("p", text)
# ("bullets", [..]) ("steps", [..]) ("table", headers, rows) ("img", rel_path, caption)
# ("code", text) ("qa", question, answer) ("break",)
# Inline: **bold** and `code`.
# --------------------------------------------------------------------------------------

TEAM = [
    ("Muhammad Farooq", "242751", "Backend APIs, AI module, security, integration, architecture"),
    ("Mohib Ur Rehman", "242724", "Frontend features, UI testing, documentation, demo support"),
    ("Urwa Imran", "242703", "Database design, migrations, React dashboards, QA and Postman"),
]


def S(name: str) -> str:
    return f"screens/{name}.png"


def D(name: str) -> str:
    return f"diagrams/{name}.png"


REPORT: list[tuple] = []
VIVA: list[tuple] = []


def add(*blocks):
    REPORT.extend(blocks)


# ======================================================================================
# 1. Summary
# ======================================================================================
add(
    ("h1", "1. Executive summary"),
    ("p", "**UniServe** is a full-stack web platform that brings a university's everyday campus services into "
          "one place: complaints, facility bookings, maintenance, transport, car-pooling, lost and found, campus "
          "events with paid tickets, past papers, teacher reviews, announcements and notifications. Students, "
          "faculty, department officers and administrators each get a dashboard built for their job."),
    ("p", "The platform's main idea is that **the AI does the first pass so people don't have to**. Every "
          "submission is screened the moment it arrives. Clean content goes live automatically, and only "
          "suspicious content (spam, abuse, gibberish, ads) is held for an administrator. Complaints are also "
          "routed to the right department by a Naive Bayes text classifier trained on 550 labelled complaints "
          "(91% test accuracy)."),
    ("table", ["Item", "Final state"], [
        ["Stack", "React 19 + Vite + Redux Toolkit + TanStack Query · NestJS 12 + TypeORM · PostgreSQL 16"],
        ["Size", "20 API modules, 128 REST endpoints, 23 database tables, 10 migrations, 30+ screens"],
        ["Roles", "Student, Faculty, Department officer, Administrator (enforced on server and in the UI)"],
        ["Sign-in", "E-mail and password, or **Continue with Google**; forgotten passwords are reset through an "
                    "e-mailed one-time link"],
        ["AI", "Complaint routing (TF-IDF + Multinomial Naive Bayes), duplicate detection, spam/abuse screening "
               "for 7 kinds of content, booking auto-approval"],
        ["Quality", "Backend 56/56 unit + 25/25 end-to-end tests, frontend 17/17 tests, 0 lint errors, "
                    "type-check clean, production builds pass"],
        ["Security", "0 known vulnerable packages (npm audit), access-control probe passed, OWASP Top-10 "
                     "controls listed in section 11"],
        ["Database", "Connected and verified through GET /api/health; all 10 migrations applied; entity "
                     "definitions match the live schema"],
    ]),
)

# ======================================================================================
# 2. Introduction
# ======================================================================================
add(
    ("h1", "2. Introduction"),
    ("h2", "2.1 Problem"),
    ("p", "Campus services at most universities run on paper forms, WhatsApp groups and email. Students cannot "
          "see what happened to a complaint, rooms get double-booked, transport is arranged by phone, and staff "
          "have no shared view of their workload. Moderating student-posted content by hand does not scale."),
    ("h2", "2.2 Solution"),
    ("p", "UniServe gives every user one sign-in and one dashboard. Each request has a status, an owner, a "
          "history and notifications. An AI layer screens and routes work automatically, so administrators only "
          "handle the exceptions."),
    ("h2", "2.3 Objectives"),
    ("bullets", [
        "A responsive React web app with role-based dashboards and protected routes.",
        "A secure NestJS REST API with JWT authentication, role-based access control and validated input.",
        "A normalised PostgreSQL schema managed through versioned migrations.",
        "AI for complaint routing, duplicate detection and automatic content moderation.",
        "Automated tests, linting and a GitHub Actions CI pipeline.",
    ]),
    ("h2", "2.4 Scope"),
    ("p", "In scope: the web client, the REST API, the database, the AI module, a simulated Raast payment flow "
          "for paid events, and documentation. Out of scope: native mobile apps, a live payment gateway, "
          "production e-mail delivery and cloud hosting."),
)

# ======================================================================================
# 3. Requirements traceability
# ======================================================================================
add(
    ("h1", "3. Requirements and how they were met"),
    ("p", "Every functional requirement from the proposal is implemented. Requirements added during development "
          "are marked **+**."),
    ("table", ["ID", "Requirement", "Where it lives", "Status"], [
        ["FR-01", "Registration (name, email, registration ID, password)", "auth module · RegisterPage", "Done"],
        ["FR-02", "Login / logout with JWT", "auth module · LoginPage · axios interceptor", "Done"],
        ["FR-03", "Profile management", "users module · ProfilePage", "Done"],
        ["FR-04", "Complaint submission with attachments", "complaints module · ComplaintsPage", "Done"],
        ["FR-05", "AI department routing with confidence", "AiService.classifyComplaint", "Done"],
        ["FR-06", "Status workflow", "COMPLAINT_STATUS_TRANSITIONS (server-enforced)", "Done"],
        ["FR-07", "Comments and status history", "complaint_comments, complaint_status_history", "Done"],
        ["FR-08", "Facility booking without conflicts", "bookings module (overlap check in a transaction)", "Done"],
        ["FR-09", "Maintenance requests", "maintenance module · MaintenancePage", "Done"],
        ["FR-10", "Targeted announcements", "announcements module (by role / department)", "Done"],
        ["FR-11", "Notifications on status changes", "notifications module · bell + NotificationsPage", "Done"],
        ["FR-12", "Search, filter, sort, paginate", "PaginationDto on every list endpoint", "Done"],
        ["FR-13", "Analytics", "dashboard module · charts on every dashboard", "Done"],
        ["FR-14", "Admin management", "users, departments, facilities, manual routing", "Done"],
        ["FR-15", "Past papers", "past-papers module · in-portal viewer", "Done"],
        ["FR-16", "Teacher reviews with averages", "teacher-reviews module (student identity hidden)", "Done"],
        ["FR-17", "Event booking, capacity, waitlist", "events module · Raast payments · ticket slip", "Done"],
        ["+", "Transport requests and shuttle routes", "transport module · TransportPage", "Done"],
        ["+", "Car-pooling ride posts", "commute module", "Done"],
        ["+", "Lost and found with claims", "lost-found module", "Done"],
        ["+", "Officer duties assigned by faculty/admin", "duties module · DutiesPage · MyDutiesCard", "Done"],
        ["+", "AI auto-approval, admin checks only held items", "AiService.autoModerate · moderation module", "Done"],
        ["+", "SLA tracking for complaints", "SlaService (hourly cron)", "Done"],
    ]),
    ("table", ["NFR", "Target", "How it is met"], [
        ["Performance", "~500 ms per normal request", "Paginated lists, indexed foreign keys, in-process AI "
                                                     "(no external call); health check reports DB latency"],
        ["Security", "Hashed passwords, protected APIs, validated input", "See section 11"],
        ["Usability", "Responsive, accessible", "Tailwind responsive layouts, dark mode, labelled form fields, "
                                               "aria-live toasts, keyboard-usable dialogs"],
        ["Maintainability", "Modular design", "One NestJS module per feature; shared DTOs, guards, decorators"],
        ["Reliability", "Transactions and constraints", "Booking writes in a transaction with row locks; foreign "
                                                       "keys and unique constraints in the schema"],
    ]),
)

# ======================================================================================
# 4. Technology stack
# ======================================================================================
add(
    ("h1", "4. Technology stack"),
    ("table", ["Layer", "Technology", "Why"], [
        ["Frontend", "React 19, TypeScript, Vite 8", "Component model, fast dev server and builds"],
        ["Routing", "React Router 7", "Nested layouts, protected and role-gated routes"],
        ["State", "Redux Toolkit (auth, UI) + TanStack Query (server data)",
         "Redux for session state; Query handles caching, refetching and loading states"],
        ["Forms", "react-hook-form + zod, shared validators", "Same rules as the server, instant feedback"],
        ["Styling", "Tailwind CSS 3, CSS variables, dark mode", "Consistent design tokens"],
        ["Charts", "Recharts", "Dashboard analytics"],
        ["Backend", "NestJS 12 (Node 24, ESM, TypeScript)", "Modules, dependency injection, guards, pipes"],
        ["ORM", "TypeORM 1.x with migrations", "Entities in TypeScript, versioned schema changes"],
        ["Database", "PostgreSQL 16", "Relational integrity, enums, JSONB, UUIDs"],
        ["Auth", "Passport JWT, bcrypt (10 rounds), SHA-256 hashed refresh tokens", "Stateless access, revocable sessions"],
        ["Security", "Helmet, CORS allow-list, @nestjs/throttler, class-validator", "OWASP controls"],
        ["AI", "Python + scikit-learn (training), TypeScript (inference)",
         "Train offline, ship a JSON model, no runtime Python needed"],
        ["Docs", "Swagger / OpenAPI at /api/docs", "Interactive API testing"],
        ["Testing", "Jest + Supertest (backend), Vitest (frontend)", "Unit and end-to-end"],
        ["CI", "GitHub Actions", "Lint, test, e2e and build on every push"],
    ]),
)

# ======================================================================================
# 5. Architecture
# ======================================================================================
add(
    ("h1", "5. System architecture"),
    ("p", "UniServe is a classic three-tier application. The React single-page app talks to the NestJS API over "
          "JSON; the API is the only thing that touches PostgreSQL. The AI model is trained in Python ahead of "
          "time and exported to JSON, which the API loads at start-up and runs in-process."),
    ("img", D("architecture"), "System architecture"),
    ("h2", "5.1 What happens on every request"),
    ("p", "Each API call passes through the same pipeline before it reaches feature code. Each stage can stop "
          "the request with its own status code, which makes failures easy to diagnose."),
    ("img", D("request-pipeline"), "Request pipeline and the error each stage can return"),
    ("table", ["Stage", "What it does", "Fails with"], [
        ["Helmet + CORS", "Security headers; only the configured frontend origin may call the API", "blocked by browser"],
        ["ThrottlerGuard", "120 requests/min per client; login, register and reset limited to 10/min", "429"],
        ["JwtAuthGuard", "Global: every route needs a valid access token unless marked @Public()", "401"],
        ["RolesGuard", "@Roles(...) and @MembersOnly() limit routes to certain roles", "403"],
        ["ValidationPipe", "DTOs with class-validator; whitelist + forbidNonWhitelisted strip and reject "
                           "unknown fields (stops mass-assignment)", "400"],
        ["Service", "Ownership checks: users only see and change their own records", "404"],
        ["TypeORM", "Parameterised queries only, no string-built SQL", "-"],
    ]),
    ("h2", "5.2 Code organisation"),
    ("code", "backend/src/\n"
             "  auth/  users/  departments/  facilities/          identity and reference data\n"
             "  complaints/  bookings/  maintenance/  transport/  commute/  lost-found/\n"
             "  events/  past-papers/  teacher-reviews/  announcements/  notifications/\n"
             "  duties/  moderation/  dashboard/  ai/  health/     cross-cutting features\n"
             "  common/    guards, decorators (@Roles, @Public, @MembersOnly, @CurrentUser), enums, DTOs\n"
             "  database/  entities (23), migrations (9), seeds\n"
             "frontend/src/\n"
             "  api/        one typed client per backend module (axios)\n"
             "  pages/      dashboard/ (14 pages)  admin/ (9 pages)  auth + landing\n"
             "  features/   landing sections, duties card, shared feature widgets\n"
             "  components/ ui kit (Button, Badge, Modal, ...)  layouts/  hooks/  store/  utils/"),
)

# ======================================================================================
# 6. Roles
# ======================================================================================
add(
    ("h1", "6. Roles and permissions"),
    ("p", "Roles are stored on the user and checked on the server for every request. The frontend mirrors the "
          "same rules so people only see what they can use, but it is never the line of defence."),
    ("table", ["Capability", "Student", "Faculty", "Officer", "Admin"], [
        ["Submit complaints, bookings, maintenance, transport, ride posts", "Yes", "Yes", "Yes", "No (reviews only)"],
        ["Upload past papers / register for events", "Yes", "Yes", "Yes", "No"],
        ["Write teacher reviews", "Yes", "No", "No", "No"],
        ["Work on complaints/maintenance of own department", "No", "No", "Yes", "Yes"],
        ["Assign duties to officers", "No", "Yes", "No", "Yes"],
        ["Receive and complete duties", "No", "No", "Yes", "No"],
        ["Release or reject AI-held content, take down AI approvals", "No", "No", "No", "Yes"],
        ["Approve bookings, verify event payments", "No", "No", "No", "Yes"],
        ["Post announcements; manage users, departments, facilities", "No", "No", "No", "Yes"],
    ]),
    ("p", "Administrators are reviewers, not participants: the `@MembersOnly()` decorator blocks them from "
          "creating complaints, bookings and other member content, and the frontend sends them to the separate "
          "admin console (/admin) instead of the member dashboard."),
)

# ======================================================================================
# 7. Project flow
# ======================================================================================
add(
    ("h1", "7. Project flow, end to end"),
    ("h2", "7.1 Visitor: landing, registration and sign-in"),
    ("steps", [
        "The landing page explains the platform and shows a live preview of the AI feed.",
        "Register: name, university e-mail, registration ID and a strong password (8-72 chars, upper, lower, "
        "digit). Public sign-up always creates a STUDENT; other roles are created by an admin.",
        "Login returns a 1-hour **access token** and a 7-day **refresh token**. The refresh token is stored in "
        "the database only as a SHA-256 hash and is rotated on every use.",
        "The axios client attaches the access token to every call. On a 401 it refreshes once and retries; if "
        "that fails the user is signed out.",
        "The app sends admins to /admin and everyone else to /dashboard.",
        "**Continue with Google** (login and register pages): Google's own sign-in pop-up returns a signed "
        "**ID token**. The browser posts it to `POST /api/auth/google`; the server verifies the signature, expiry "
        "and audience (our client ID) with `google-auth-library` and accepts only verified Google e-mails. A new "
        "e-mail becomes a STUDENT account; an existing account with the same e-mail is linked to that Google ID. "
        "From then on it is a normal UniServe session with our own JWTs. No Google password or client secret "
        "ever reaches our server.",
        "**Forgot password:** the user enters their e-mail and always sees the same reply, whether or not the "
        "account exists, so e-mails cannot be probed. If it exists, a reset link valid for 15 minutes is "
        "e-mailed through SMTP (nodemailer). The link's token is signed with a key that includes the current "
        "password hash, so it stops working as soon as it is used. Without SMTP settings (development), the "
        "e-mail is written to the server log instead.",
    ]),
    ("img", S("01-landing"), "Landing page with the live AI preview"),
    ("img", S("02-login"), "Login page with Continue with Google and demo accounts"),

    ("h2", "7.2 Student"),
    ("p", "The overview shows the student's open items, recent complaints and quick actions."),
    ("img", S("11-student-overview"), "Student overview"),
    ("h3", "Complaint"),
    ("steps", [
        "The student writes a title and description and can attach files.",
        "The AI screens the text. Spam is held for the admin and not routed.",
        "Clean complaints are classified: if the model is at least 65% confident, the complaint goes straight to "
        "that department; otherwise it waits for manual routing.",
        "The AI also compares the text with open complaints in the same department and records a possible "
        "duplicate (cosine similarity above 0.75).",
        "Officers move it through the workflow; each change is recorded in the history and notifies the "
        "student. An hourly SLA job flags complaints that pass their deadline.",
    ]),
    ("img", S("12-student-complaints"), "Student complaints with status and routing"),
    ("h3", "Facility booking"),
    ("steps", [
        "The booking wizard shows the facility, the next 14 days, and half-hour start times already marked "
        "free, booked or past.",
        "The server re-checks everything: opening hours, at most 4 hours, at most 120 days ahead, and no overlap "
        "with another approved or pending booking (checked inside a transaction).",
        "The AI screens the purpose. A clean booking is approved immediately; anything flagged, and every "
        "recurring series, waits for the admin.",
    ]),
    ("img", S("13-student-bookings"), "Bookings with the slot picker"),
    ("h3", "Events and paid tickets"),
    ("steps", [
        "Free event: register, or join the waitlist if the event is full.",
        "Paid event: the registration becomes PAYMENT_PENDING; the student pays by Raast and submits the "
        "reference, which moves it to AWAITING_APPROVAL.",
        "The admin matches the reference and approves; the student gets a ticket slip with a barcode to "
        "download or print.",
    ]),
    ("img", S("15-student-events"), "Campus events"),
    ("h3", "Past papers, teacher reviews, transport and more"),
    ("bullets", [
        "**Past papers:** upload a photo or PDF (up to about 4 MB) with course, semester and year; the AI "
        "screens the title and notes; others browse, filter and open papers in the built-in viewer.",
        "**Teacher reviews:** star rating plus a comment, screened by the AI; the student's identity is never "
        "returned by the API.",
        "**Transport:** request a vehicle with at least the minimum notice; a department officer or the admin "
        "approves or rejects it. Shuttle routes are listed for everyone.",
        "**Car-pooling, lost and found, maintenance:** post, browse, claim and track, all screened by the AI.",
    ]),
    ("img", S("14-student-past-papers"), "Past papers"),
    ("img", S("17-student-teacher-reviews"), "Teacher reviews"),
    ("img", S("16-student-transport"), "Transport requests"),

    ("h2", "7.3 Department officer"),
    ("steps", [
        "The officer's overview shows open work in their department, items assigned to them, overdue items, "
        "and a My duties card.",
        "They take complaints and maintenance jobs through their workflows, adding comments.",
        "Duties assigned by faculty or the admin appear with priority and due date. The officer starts a duty "
        "and marks it done with a short report, which notifies whoever assigned it.",
    ]),
    ("img", S("18-officer-overview"), "Officer overview with the My duties card"),
    ("img", S("19-officer-duties"), "Officer duties"),

    ("h2", "7.4 Faculty"),
    ("p", "Faculty use the member dashboard like students. They can also assign duties to officers. The server "
          "checks that the assignee is an active officer and that the due date is in the future, and faculty see "
          "only the duties they assigned."),

    ("h2", "7.5 Administrator"),
    ("steps", [
        "The admin dashboard is a to-do list: items held by the AI, bookings and payments waiting, items never "
        "screened, and open officer duties, followed by campus analytics.",
        "**Held by AI** is the one queue an admin must check: \"Not spam, publish\" or \"Reject\". Approving a "
        "held complaint routes it to its predicted department.",
        "**AI approvals** lists what the AI published in the last 7 days, so the admin can take down a mistake.",
        "Approve or reject held bookings, verify Raast payments, manage transport, assign officer duties, post "
        "announcements, and manage users, departments and facilities.",
    ]),
    ("img", S("03-admin-dashboard"), "Admin dashboard"),
    ("img", S("04-admin-held-by-ai"), "Held by AI: the only moderation queue"),
    ("img", S("05-admin-ai-approvals"), "AI approvals: what the AI published on its own"),
    ("img", S("06-admin-bookings"), "Admin bookings"),
    ("img", S("07-admin-events-tickets"), "Events and ticket payments"),
    ("img", S("09-admin-duties"), "Officer duties (admin view)"),
)

# ======================================================================================
# 8. AI
# ======================================================================================
add(
    ("h1", "8. AI module"),
    ("h2", "8.1 Complaint routing"),
    ("table", ["Aspect", "Detail"], [
        ["Problem", "Send each complaint to the right department without a person reading it"],
        ["Dataset", "550 labelled complaints (ai/complaints.csv) across 5 departments: Administration, IT, "
                    "Maintenance, Security, Transport"],
        ["Features", "Lower-cased, cleaned text → TF-IDF vectors (unigrams, up to 1,000 features; 279 terms kept)"],
        ["Model", "Multinomial Naive Bayes (scikit-learn), compared against logistic regression in ai/train.py"],
        ["Evaluation", "80/20 split: 440 train, 110 test. Accuracy 90.9%. Per class: Administration 100%, IT "
                       "100%, Maintenance 90.9%, Transport 90.9%, Security 72.7%"],
        ["Deployment", "Vocabulary, IDF weights, class priors and feature log-probabilities exported to "
                       "ai/model/model.json; AiService repeats the same maths in TypeScript. "
                       "parity_test_cases.json checks that both give the same answer"],
        ["Decision rule", "Confidence ≥ 0.65 → route automatically; below that → \"needs manual routing\" on "
                          "the admin dashboard"],
        ["Duplicates", "Cosine similarity of TF-IDF vectors against open complaints in the same department; "
                       "> 0.75 is noted in the complaint history"],
    ]),
    ("p", "Why Naive Bayes? It trains in seconds on a small dataset, works well with word counts, gives a "
          "probability for every class (our confidence score), and is simple enough to re-implement exactly in "
          "TypeScript, so the API needs no Python at runtime."),
    ("h2", "8.2 Automatic moderation"),
    ("p", "Every piece of member content passes through `AiService.autoModerate(title, body)`. It adds up "
          "weighted signals and holds anything that scores 0.45 or more."),
    ("table", ["Signal", "Weight", "Example"], [
        ["Spam keywords (each)", "+0.25", "\"free money\", \"click here\", \"crypto\""],
        ["Two or more links / a link shortener", "+0.30 / +0.20", "bit.ly, tinyurl"],
        ["Mostly capital letters", "+0.25", "\"BUY NOW CHEAP NOTES\""],
        ["A character repeated 6+ times", "+0.20", "\"!!!!!!\""],
        ["Abusive language (English + Roman Urdu)", "+0.50", "one hit is enough to hold"],
        ["Promotion / WhatsApp lures", "+0.30", "\"dm me\", \"join my group\""],
        ["Gibberish (long words with almost no vowels)", "+0.45", "\"asdfghjkl qwrtzxcv\""],
        ["One word repeated across most of the text", "+0.30", "\"good good good good ...\""],
    ]),
    ("img", D("ai-moderation-flow"), "How every submission is screened"),
    ("p", "The result is stored with the item: status (APPROVED or SPAM), a spam score, a readable note "
          "(\"Auto-approved by AI: ...\" or \"Held by AI: ...\") and the time it was reviewed. Because the rules "
          "are transparent, the admin can always see why something was held."),
)

# ======================================================================================
# 9. Database
# ======================================================================================
add(
    ("h1", "9. Database design"),
    ("img", D("data-model"), "Core tables and relationships"),
    ("bullets", [
        "**23 tables**, UUID primary keys, created/updated timestamps, PostgreSQL enums for statuses, roles "
        "and priorities, and JSONB for audit metadata.",
        "**Third normal form:** comments, status history, attachments and registrations each have their own "
        "table; users reference departments by foreign key instead of repeating names.",
        "**Integrity:** foreign keys with suitable ON DELETE rules, unique constraints (e-mail, registration "
        "ID, department name, one registration per user per event, unique payment reference), and indexes on "
        "the columns lists filter by.",
        "**Migrations:** the schema is only changed through 9 versioned TypeORM migrations "
        "(`npm run migration:run`); `synchronize` is off.",
    ]),
    ("table", ["Migration", "What it adds"], [
        ["1702512000000 InitialSchema", "Users, departments, complaints, comments, history, bookings, facilities, "
                                        "maintenance, announcements, notifications, attachments, audit log, refresh tokens"],
        ["1702600000000 AddCampusModules", "Past papers, teacher reviews"],
        ["1702700000000 ModerationAndEvents", "Moderation columns, campus events, registrations"],
        ["1702800000000 EventPayments", "Raast payment fields and statuses"],
        ["1702900000000 PastPaperFileUrlText", "Store uploaded files as text (data URLs)"],
        ["1703000000000 CampusServicesExpansion", "Transport, bus routes, ride posts, lost and found"],
        ["1703100000000 StudentExperience", "Past-paper comments, booking recurrence, extra fields"],
        ["1703200000000 AiAutoModerationAndDuties", "Complaint moderation columns, booking AI note, officer_duties"],
        ["1703200000001 AutoApproveAiBacklog", "Moves the old AI_APPROVED state to APPROVED"],
    ]),
    ("h2", "9.1 Connection check (final phase)"),
    ("bullets", [
        "`GET /api/health` (public) runs `SELECT 1` and asks TypeORM for pending migrations. It returns "
        "`{status: \"ok\", database: \"connected\", migrationsPending: false, dbLatencyMs, uptimeSeconds}`, or "
        "HTTP 503 if the database is unreachable. It exposes no configuration or secrets.",
        "All 10 migrations show as applied.",
        "TypeORM's schema diff was used to compare the entity classes with the live database. Column types, "
        "lengths, enum names and UUID foreign keys in 9 entities were corrected so the code describes the real "
        "schema exactly; the only remaining differences are constraint names.",
    ]),
    ("img", D("complaint-lifecycle"), "Complaint lifecycle (server-enforced)"),
    ("table", ["Priority", "First response", "Resolution deadline"], [
        ["Urgent", "1 hour", "24 hours"], ["High", "4 hours", "48 hours"],
        ["Medium", "8 hours", "72 hours"], ["Low", "24 hours", "120 hours"],
    ]),
)

# ======================================================================================
# 10. API
# ======================================================================================
add(
    ("h1", "10. API design"),
    ("p", "REST over JSON under the `/api` prefix, documented with Swagger at `/api/docs`. Lists accept "
          "`page`, `limit`, `search`, `sortBy`, `sortOrder` and module-specific filters, and return "
          "`{data, meta: {total, page, limit, totalPages}}`."),
    ("table", ["Module", "Base path", "Endpoints", "Highlights"], [
        ["Auth", "/auth", "8", "register, login, Google sign-in, refresh, logout, me, password-reset request / confirm"],
        ["Users", "/users", "8", "admin user management, profile update"],
        ["Departments / Facilities", "/departments, /facilities", "4 + 5", "reference data (admin-managed)"],
        ["Complaints", "/complaints", "13", "create, list, overdue, detail, status, assign, route, comments, feedback, reopen, attachments"],
        ["Bookings", "/bookings", "11", "create, recurring, availability slots, approve / reject, cancel"],
        ["Events", "/events", "17", "CRUD, register / cancel, Raast pay, approve / reject payment, slip, ticket"],
        ["Past papers", "/past-papers", "8", "upload, browse, view, comments"],
        ["Teacher reviews", "/teacher-reviews", "5", "submit, list, per-teacher summary"],
        ["Maintenance", "/maintenance", "5", "report, assign, update"],
        ["Transport / Commute", "/transport, /commute", "7 + 8", "vehicle requests, routes, ride posts"],
        ["Lost & found", "/lost-found", "6", "post, claim, resolve"],
        ["Duties", "/duties", "5", "officers, assign, list, update status, cancel"],
        ["Moderation", "/moderation", "5", "queue, held (spam), auto-approved, approve / reject (take down)"],
        ["Announcements / Notifications", "/announcements, /notifications", "4 + 4", "targeted posts, unread count"],
        ["Dashboard / AI / Health", "/dashboard, /ai, /health", "1 + 3 + 1", "role stats, classify, DB status"],
        ["Total", "", "128", ""],
    ]),
    ("img", S("20-swagger"), "Swagger / OpenAPI documentation"),
)

# ======================================================================================
# 11. Security
# ======================================================================================
add(
    ("h1", "11. Security"),
    ("h2", "11.1 Controls in place"),
    ("table", ["Risk (OWASP 2021)", "Control"], [
        ["A01 Broken access control", "Global JWT guard; @Roles / @MembersOnly on every privileged route; "
                                      "services filter by owner and return 404 for other users' records; route "
                                      "guards in the UI"],
        ["A02 Cryptographic failures", "bcrypt (10 rounds) for passwords; refresh tokens stored only as SHA-256 "
                                       "hashes; JWT secret must be set and at least 24 characters or the API "
                                       "refuses to start"],
        ["A03 Injection", "TypeORM parameterised queries; DTO validation with whitelisting; React escapes output; "
                          "event links must be http(s)"],
        ["A04 Insecure design", "Server-side state machines (complaints, bookings, payments, duties); admins "
                                "cannot create member content; test-only payment simulator disabled in "
                                "production"],
        ["A05 Security misconfiguration", "Helmet headers, CORS allow-list, no default DB password in code, "
                                          "docker-compose refuses to start without one"],
        ["A06 Vulnerable components", "npm audit: 0 vulnerabilities in backend and frontend"],
        ["A07 Identification and authentication", "Strong-password rule, 10 auth attempts per minute, "
                                                   "constant-time login (a dummy hash is compared for unknown "
                                                   "e-mails), reset tokens expire in 15 minutes and are single-use, "
                                                   "password change signs out all sessions; Google ID tokens are "
                                                   "checked for signature, audience and a verified e-mail"],
        ["A08 Data integrity", "Booking conflicts checked in a transaction with row locks; unique payment "
                               "references; migrations under version control"],
        ["A09 Logging and monitoring", "Audit log table, status history, structured Nest logger, health endpoint"],
        ["A10 SSRF", "The server never fetches user-supplied URLs"],
    ]),
    ("h2", "11.2 Final security audit: what was found and fixed"),
    ("table", ["Finding", "Risk", "Fix"], [
        ["Database password fallback hard-coded in database.config.ts and data-source.ts", "High",
         "Removed; the app now fails fast if DATABASE_PASSWORD is missing"],
        ["docker-compose.yml shipped a default Postgres password", "Medium",
         "Uses ${DATABASE_PASSWORD:?...} so it must come from .env"],
        [".env.example contained a real-looking password", "Medium",
         "Replaced with a placeholder (change-me). The old value is still in git history, so it should be "
         "changed if it was ever real"],
        ["Raast payment simulator reachable in any environment", "Medium",
         "Returns 404 when NODE_ENV=production"],
        ["19 moderate advisories in dev dependencies (minimatch/glob ReDoS)", "Low",
         "npm overrides to patched versions; npm audit now reports 0"],
        ["No way to verify the database connection at runtime", "Low", "Added GET /api/health"],
    ]),
    ("h2", "11.3 Access-control probe (run against the live API)"),
    ("table", ["Attempt", "Expected", "Result"], [
        ["Student B reads, comments on, or cancels Student A's complaint / booking, or opens A's event ticket",
         "Denied", "404 (pass)"],
        ["Student B marks Student A's notification read", "Denied", "404 (pass)"],
        ["Student calls moderation, booking approval or user list", "Denied", "403 (pass)"],
        ["No token / forged token", "Denied", "401 (pass)"],
        ["Register with role: ADMIN in the body", "Rejected", "400 (pass)"],
        ["SQL injection string in search", "Harmless", "200 with no data leak (pass)"],
    ]),
)

# ======================================================================================
# 12. Testing
# ======================================================================================
add(
    ("h1", "12. Testing and quality"),
    ("table", ["Check", "Command", "Result"], [
        ["Backend unit tests (AI, auth incl. Google sign-in and reset e-mails, bookings, complaints)", "npm test",
         "56 / 56 passed, 4 suites"],
        ["Backend end-to-end tests (real HTTP + test DB)", "npm run test:e2e", "25 / 25 passed"],
        ["Frontend tests (shared validators)", "npx vitest run", "17 / 17 passed"],
        ["Backend lint", "npx eslint \"{src,test}/**/*.ts\"", "0 problems"],
        ["Frontend lint", "npm run lint (oxlint)", "0 errors, 21 advisory warnings"],
        ["Type checking", "npx tsc --noEmit (both apps)", "clean"],
        ["Production builds", "npm run build (both apps)", "pass; pages code-split, no chunk over 500 kB"],
        ["Dependency audit", "npm audit (both apps)", "0 vulnerabilities"],
        ["Database", "GET /api/health", "connected, 0 pending migrations"],
    ]),
    ("h2", "12.1 Manual test cases (browser)"),
    ("table", ["ID", "Scenario", "Expected", "Result"], [
        ["TC-01", "Admin logs in", "Lands on /admin; /dashboard/* redirects to /admin", "Pass"],
        ["TC-02", "Wrong password", "Generic error, no hint whether the e-mail exists", "Pass"],
        ["TC-03", "Student submits a clean complaint", "Routed to the predicted department", "Pass"],
        ["TC-04", "Student submits gibberish", "Held by AI, not routed, admin notified", "Pass"],
        ["TC-05", "Abusive teacher review", "Held by AI; does not appear for other students", "Pass"],
        ["TC-06", "Book a free 2-hour slot", "Approved immediately by the AI", "Pass"],
        ["TC-07", "Book an overlapping slot", "Rejected with a conflict message", "Pass"],
        ["TC-08", "Paid event with Raast reference", "Awaiting approval → admin approves → ticket", "Pass"],
        ["TC-09", "Admin assigns a duty with a past due date", "Validation error", "Pass"],
        ["TC-10", "Officer starts then completes a duty", "Report required; assigner notified", "Pass"],
        ["TC-11", "Admin releases a held item", "Item is published and leaves the queue", "Pass"],
        ["TC-12", "Forgot password for a registered e-mail", "Same neutral message; reset link e-mailed (logged "
                  "in development)", "Pass"],
        ["TC-13", "Reset with a forged or already-used token", "\"Invalid or expired\" error", "Pass"],
        ["TC-14", "Login page", "Continue with Google button shown; a forged Google token is rejected (401)", "Pass"],
        ["TC-15", "Open an unknown URL", "404 page with a link back to the right dashboard", "Pass"],
    ]),
    ("h2", "12.2 Code clean-up in the final phase"),
    ("bullets", [
        "Backend lint brought to zero: removed `any` casts in tests, unused imports and variables, and a typed "
        "JWT expiry option.",
        "Frontend: pages that showed \"time has passed\" labels now use a small `useNow()` hook, so the labels "
        "update every minute and renders stay pure. The mobile menu now closes on navigation without an extra "
        "effect, and a phone-number regex no longer has redundant escapes.",
        "Entity classes aligned with the live schema (see 9.1).",
        "Unit tests were added for the AI moderation (clean, spam, abusive and gibberish input) and for booking "
        "auto-approval.",
        "Every page is now loaded on first visit (`React.lazy` + `Suspense`) and large libraries are split into "
        "their own cached files, so the first download fell from one 1.68 MB file to about 120 kB of app code "
        "plus shared libraries.",
        "Unknown URLs show a proper 404 page instead of silently redirecting to the home page.",
        "Ownership failures on bookings and event tickets now return 404 like the rest of the API (they returned "
        "403, which revealed that the record exists); an end-to-end test covers it.",
        "The remaining 21 frontend warnings are advisory React Compiler hints (data loading inside effects, "
        "hook dependency lists, files that export both components and helpers). They do not affect behaviour "
        "and are left as they are.",
    ]),
)

# ======================================================================================
# 13. DevOps
# ======================================================================================
add(
    ("h1", "13. Running, CI and deployment"),
    ("h2", "13.1 Run locally"),
    ("code", "# 1. Database (PostgreSQL 16) - either a local install or Docker:\n"
             "cd backend\n"
             "cp .env.example .env          # set DATABASE_PASSWORD and a JWT_SECRET of 24+ characters\n"
             "docker compose up -d          # optional: Postgres + pgAdmin\n\n"
             "# 2. API\n"
             "npm install\n"
             "npm run migration:run\n"
             "npm run seed                  # demo users, departments, facilities, sample data\n"
             "npm run start:dev             # http://localhost:3000/api  (docs: /api/docs)\n\n"
             "# 3. Web app\n"
             "cd ../frontend\n"
             "npm install\n"
             "npm run dev                   # http://localhost:5173"),
    ("h2", "13.2 Continuous integration"),
    ("p", "`.github/workflows/ci.yml` runs on every push and pull request. Backend job: start a PostgreSQL "
          "service container, `npm ci`, write a CI-only .env, run migrations, ESLint, unit tests with coverage, "
          "end-to-end tests and the production build, then upload the coverage report. Frontend job: `npm ci`, "
          "lint, tests and build."),
    ("h2", "13.3 Configuration"),
    ("table", ["Variable", "Purpose"], [
        ["DATABASE_HOST / PORT / USERNAME / PASSWORD / NAME", "PostgreSQL connection (password is required)"],
        ["JWT_SECRET, JWT_EXPIRATION", "Token signing (secret required, 24+ chars); access token lifetime (1h)"],
        ["CORS_ORIGIN", "Comma-separated list of allowed frontend origins"],
        ["THROTTLE_TTL, THROTTLE_LIMIT", "Global rate limit window and count"],
        ["NODE_ENV", "production disables the payment simulator"],
        ["GOOGLE_CLIENT_ID (and VITE_GOOGLE_CLIENT_ID)", "OAuth client ID for Continue with Google; the button is "
                                                         "hidden when it is not set"],
        ["SMTP_HOST / PORT / SECURE / USER / PASSWORD, MAIL_FROM", "Outgoing mail for password-reset links "
                                                                  "(e.g. Gmail with an app password)"],
        ["FRONTEND_URL", "Base of the link placed in reset e-mails"],
        ["VITE_API_URL (frontend)", "Base URL of the API"],
    ]),
)

# ======================================================================================
# 14-16. Discussion
# ======================================================================================
add(
    ("h1", "14. Limitations"),
    ("bullets", [
        "Raast payments are verified by an admin matching references; there is no live bank integration.",
        "Notifications are in-app only; only password-reset links are e-mailed.",
        "The routing model is trained on 550 examples; Security is the weakest class (73%) and needs more data.",
        "The spam screen is rule-based. It is transparent and fast, but new kinds of spam need new rules.",
        "Uploaded papers are stored in the database as data URLs (about 4 MB each); object storage would scale "
        "better.",
    ]),
    ("h1", "15. Future work"),
    ("bullets", [
        "Retrain the router on real complaints, using admin corrections as new labels (active learning).",
        "Replace or complement the spam rules with a trained toxicity model, keeping the readable notes.",
        "E-mail and push notifications for complaint and booking updates; a mobile app (React Native) sharing the same API.",
        "Live payment gateway; S3-compatible storage for files.",
        "Containerised deployment with HTTPS, backups and monitoring.",
    ]),
    ("h1", "16. Conclusion"),
    ("p", "UniServe meets every functional and non-functional requirement in the proposal and adds transport, "
          "car-pooling, lost and found, officer duties and AI-first moderation. The final phase confirmed the "
          "database connection and schema, closed the remaining security gaps, brought the code to zero lint "
          "errors and passing tests, and documented the whole system. The result is a working, secure and "
          "maintainable platform, and a solid base for a real campus deployment."),
)

# ======================================================================================
# Appendices
# ======================================================================================
add(
    ("h1", "Appendix A. Team"),
    ("table", ["Member", "Reg. ID", "Main responsibilities"], [list(t) for t in TEAM]),
    ("h1", "Appendix B. Demo accounts (seed data, password: password123)"),
    ("table", ["Role", "E-mail", "Use it to show"], [
        ["Administrator", "admin@uniserve.edu", "Admin console, Held by AI, payments, duties"],
        ["Student", "muhammad.farooq@uniserve.edu", "Complaints, bookings, events, papers, reviews"],
        ["Student", "ayesha.malik@uniserve.edu", "A second student (access-control demo)"],
        ["Officer (Maintenance)", "sara.ahmed@uniserve.edu", "Officer dashboard and duties"],
        ["Officer (Transport)", "fatima.noor@uniserve.edu", "Transport approvals"],
    ]),
    ("p", "These accounts exist only in the seeded development database. Change or remove them before any real "
          "deployment."),
)

# ======================================================================================
# Viva preparation (also its own file)
# ======================================================================================
VIVA.extend([
    ("h1", "Viva preparation"),
    ("h2", "Numbers to remember"),
    ("table", ["What", "Number"], [
        ["API modules / endpoints", "20 / 128"],
        ["Database tables / migrations", "23 / 10"],
        ["Roles", "4: Student, Faculty, Department officer, Admin"],
        ["AI dataset / test accuracy", "550 complaints, 5 departments / 90.9% on 110 held-out"],
        ["Routing confidence threshold", "0.65"],
        ["Duplicate similarity threshold", "0.75 (cosine on TF-IDF)"],
        ["Spam hold threshold", "score ≥ 0.45"],
        ["Booking rules", "≤ 4 hours, ≤ 120 days ahead, auto-approved if clean"],
        ["Tokens", "access 1 hour, refresh 7 days (rotated, stored hashed)"],
        ["Rate limits", "120 requests/min; auth 10/min"],
        ["Tests", "backend 56 unit + 25 e2e, frontend 17"],
        ["Password-reset link", "valid 15 minutes, single use"],
    ]),
    ("h2", "Five-minute demo script"),
    ("steps", [
        "Landing page (30 s): the problem, the AI feed preview, the before/after section.",
        "Log in as the student (90 s): submit a clean complaint → show it routed with a confidence score. "
        "Submit \"asdfghjkl qwrtzxcv\" → show it rejected/held. Book a free slot → approved instantly.",
        "Paid event (45 s): register, enter a Raast reference, show \"awaiting approval\".",
        "Log in as the admin (90 s): dashboard counts → Held by AI (release one, reject one) → approve the "
        "payment → assign a duty to Sara with a due date.",
        "Log in as Sara (30 s): the duty on her overview → Start → Mark done with a note.",
        "Close (15 s): Swagger at /api/docs and /api/health showing the database connected.",
    ]),
    ("h2", "Questions and answers"),
    ("h3", "Project and design"),
    ("qa", "What problem does UniServe solve?",
     "Campus services are spread over paper, e-mail and WhatsApp, so nothing is tracked. UniServe puts them in "
     "one system where every request has a status, an owner, a history and notifications, and the AI handles "
     "the first pass so staff only deal with exceptions."),
    ("qa", "Why a three-tier architecture?",
     "Each tier can change on its own: the React app only knows the REST contract, the API owns all business "
     "rules and security, and only the API touches the database. It also means another client, such as a mobile "
     "app, could use the same API."),
    ("qa", "Why NestJS instead of plain Express?",
     "NestJS runs on Express but adds structure: modules, dependency injection, guards, pipes and decorators. "
     "Security and validation become declarative and global (@Roles, ValidationPipe), and the code stays "
     "consistent across 20 modules."),
    ("qa", "Why PostgreSQL rather than MongoDB?",
     "The data is highly relational (users, departments, complaints, bookings, registrations) and needs "
     "integrity: foreign keys, unique constraints, transactions for booking conflicts and payments, and enums "
     "for statuses. A relational database gives these for free."),
    ("qa", "Why both Redux and TanStack Query?",
     "They solve different problems. Redux holds client state that many components share: the signed-in user, "
     "tokens, theme and toasts. TanStack Query manages server data: caching, refetching, loading and error "
     "states, and invalidation after a mutation. Putting server data in Redux would mean writing all of that "
     "by hand."),
    ("h3", "Security"),
    ("qa", "How does authentication work?",
     "Login checks the bcrypt hash and returns a short-lived JWT access token (1 hour) and a refresh token "
     "(7 days). The access token goes in the Authorization header. The refresh token is stored in the database "
     "only as a SHA-256 hash; each refresh revokes it and issues a new pair (rotation), so a stolen refresh "
     "token can be used only once and logout or a password change revokes all sessions."),
    ("qa", "How does Continue with Google work, and is it secure?",
     "We use Google Identity Services. Google's pop-up signs the user in and gives the browser an ID token, a "
     "JWT signed by Google. The frontend sends only that token to POST /api/auth/google. The server verifies it "
     "with google-auth-library: Google's signature, the expiry, and that the audience is our client ID, so a "
     "token issued for another site is rejected. It also requires a verified e-mail. A new e-mail becomes a "
     "STUDENT; an existing account is linked to the Google ID (a unique column). After that we issue our own "
     "access and refresh tokens, so the rest of the app does not care how the user signed in. We never see a "
     "Google password and need no client secret, because this is the ID-token flow, not the "
     "authorization-code flow."),
    ("qa", "How does forgot password work?",
     "The request always answers with the same message, so nobody can test which e-mails have accounts, and "
     "the e-mail is sent without waiting so the timing gives nothing away either. The link carries a JWT that "
     "expires in 15 minutes and is signed with JWT_SECRET plus the user's current password hash. Once the "
     "password changes, the hash changes and the link is dead, which makes it single-use without storing "
     "anything. Resetting also signs out every session. E-mail goes through SMTP with nodemailer; in "
     "development it is written to the server log."),
    ("qa", "JWT is stateless, so how do you log someone out?",
     "The access token simply expires within an hour. Logout revokes the refresh token in the database, so no "
     "new access token can be issued. A password change revokes every refresh token for that user."),
    ("qa", "How is authorisation enforced?",
     "On the server, in layers. A global JwtAuthGuard requires a valid token everywhere except @Public() "
     "routes. RolesGuard reads @Roles() and @MembersOnly() metadata. Services then check ownership, so a student "
     "asking for someone else's complaint gets 404 (not 403, which would reveal that it exists). The React "
     "route guards only improve usability."),
    ("qa", "What stops a user from making themselves an admin at sign-up?",
     "The register DTO has no role field and ValidationPipe uses whitelist + forbidNonWhitelisted, so sending "
     "role returns 400. The service also always creates a STUDENT. We tested this in the access-control probe."),
    ("qa", "How do you prevent SQL injection?",
     "All queries go through TypeORM's repositories or query builder with bound parameters; user input is "
     "never concatenated into SQL. We tested search with injection strings and got a normal empty result."),
    ("qa", "And XSS?",
     "React escapes everything it renders, we never use dangerouslySetInnerHTML for user content, Helmet sets "
     "security headers, and links in events must be http(s) so a javascript: URL cannot be stored."),
    ("qa", "What did the final security audit change?",
     "We removed hard-coded database password fallbacks, made docker-compose require the password from .env, "
     "replaced a real-looking password in .env.example, disabled the Raast simulator in production, patched "
     "vulnerable dev dependencies to reach 0 npm audit findings, and added a health endpoint."),
    ("qa", "Why does login take the same time for an unknown e-mail?",
     "If we returned immediately for unknown e-mails, an attacker could time responses to find valid accounts. "
     "We compare against a dummy bcrypt hash, so both cases do the same work, and the error message is generic."),
    ("h3", "AI"),
    ("qa", "Explain how complaint routing works.",
     "The text is cleaned and turned into a TF-IDF vector. A Multinomial Naive Bayes model gives a probability "
     "for each of the 5 departments. If the best one is at least 65% likely, the complaint is routed there "
     "automatically; otherwise an admin routes it by hand. The prediction and confidence are saved on the "
     "complaint."),
    ("qa", "What is TF-IDF?",
     "Term frequency times inverse document frequency. A word scores high if it appears often in this complaint "
     "but rarely across all complaints, so words like \"wifi\" or \"bus\" carry weight and common words like "
     "\"the\" do not."),
    ("qa", "Why Naive Bayes and not a neural network?",
     "With 550 examples a neural network would overfit. Naive Bayes trains in seconds, is a strong baseline for "
     "text, gives calibrated-enough probabilities for a confidence threshold, and is simple enough to run in "
     "TypeScript from a JSON file, so production needs no Python or GPU."),
    ("qa", "How do you know the TypeScript version matches the Python model?",
     "train.py exports parity_test_cases.json: sample texts with the probabilities scikit-learn produced. The "
     "TypeScript implementation is checked against them in a unit test."),
    ("qa", "What is the accuracy, and where is it weak?",
     "90.9% on 110 held-out complaints. Security is the weakest class at 72.7% because security complaints "
     "share words with maintenance and administration. The 65% threshold sends uncertain cases to a person "
     "instead of guessing."),
    ("qa", "How does spam moderation work, and why rules instead of ML?",
     "autoModerate adds weighted signals (spam phrases, links, capitals, abuse in English and Roman Urdu, "
     "WhatsApp lures, gibberish, repeated words) and holds anything scoring 0.45 or more. We had no labelled "
     "spam dataset; rules are transparent, so the admin sees exactly why something was held, and safe, "
     "because a false positive only means a person takes a look."),
    ("qa", "What happens if the AI makes a mistake?",
     "Both directions are covered. A wrongly held item appears in Held by AI, where the admin clicks \"Not "
     "spam, publish\". A wrongly approved item appears in AI approvals for 7 days, where the admin can take it "
     "down. A low-confidence routing goes to manual routing."),
    ("qa", "How are duplicate complaints detected?",
     "The new complaint's TF-IDF vector is compared with open complaints in the same department using cosine "
     "similarity. Above 0.75 it is recorded in the history as a possible duplicate, so the officer can merge "
     "the work."),
    ("h3", "Database"),
    ("qa", "Is your schema normalised?",
     "Yes, to third normal form. Repeating data lives in child tables (comments, status history, attachments, "
     "registrations) and every non-key column depends only on its table's key; for example, users reference "
     "departments by ID instead of storing the department name."),
    ("qa", "Why UUIDs instead of auto-increment IDs?",
     "They cannot be guessed or enumerated (/complaints/1, /2, ...), they are unique across tables, and they "
     "can be generated without a round trip to the database."),
    ("qa", "Why migrations instead of synchronize: true?",
     "synchronize can silently drop or alter columns and data. Migrations are versioned, reviewed, repeatable "
     "on every machine and in CI, and can be rolled back."),
    ("qa", "How do you stop double bookings?",
     "The service checks for overlapping approved or pending bookings for the same facility inside a "
     "transaction, locking the rows it reads (SELECT ... FOR UPDATE), before saving, and the UI greys out booked slots. The check is on the server, so two people "
     "clicking at the same moment cannot both succeed."),
    ("qa", "How did you confirm the database is fully connected?",
     "GET /api/health runs SELECT 1, measures latency and checks for pending migrations. We also listed all "
     "10 migrations as applied and ran TypeORM's schema diff to make sure the entity classes match the live "
     "tables."),
    ("h3", "Frontend"),
    ("qa", "How do protected routes work?",
     "ProtectedRoute checks the Redux auth state and redirects to /login. Role-gated routes redirect admins "
     "to /admin and members to /dashboard. The server enforces the same rules, so changing the frontend "
     "cannot unlock anything."),
    ("qa", "How did you keep the frontend fast?",
     "Routes are code-split with React.lazy and Suspense, so each page downloads the first time it is opened, "
     "and Vite puts big libraries (React, charts, calendar, animation) in separate files the browser caches. "
     "The app's own start-up code is about 120 kB instead of one 1.7 MB file. Server data is cached by "
     "TanStack Query, so moving between pages does not refetch everything."),
    ("qa", "What happens when the access token expires mid-session?",
     "The axios response interceptor catches the 401, calls /auth/refresh once (queuing other failed "
     "requests), saves the new tokens and retries. If refresh fails, the user is logged out."),
    ("qa", "How is validation shared between frontend and backend?",
     "The same rules (names, registration IDs, strong passwords, phone numbers) exist in "
     "frontend/src/utils/validators.ts and backend common/validation. The frontend gives instant feedback; the "
     "backend DTOs are the real gate."),
    ("h3", "Testing and DevOps"),
    ("qa", "What do your tests cover?",
     "Unit tests cover the AI service (preprocessing, parity with Python, similarity, moderation), auth "
     "(hashing, tokens, reset e-mails, Google sign-in), bookings (conflicts, auto-approval) and complaints "
     "(transitions, routing). The 25 end-to-end tests "
     "call the real API over HTTP against a test database: auth flows, role checks, validation errors and main "
     "CRUD paths. Frontend tests cover the shared validators."),
    ("qa", "What does your CI pipeline do?",
     "On every push GitHub Actions starts PostgreSQL, installs dependencies, runs migrations, lint, unit tests "
     "with coverage, end-to-end tests and the build for the backend, then lint, tests and build for the "
     "frontend. A failing step fails the run."),
    ("h3", "Process and reflection"),
    ("qa", "How did you work as a team?",
     "Four one-week sprints with a shared GitHub repository and feature branches merged through pull requests. "
     "Backend and AI, database and dashboards, and frontend and testing were split among the three members "
     "(Appendix A)."),
    ("qa", "What was the hardest part?",
     "Making AI moderation trustworthy. Auto-publishing is only safe if mistakes are visible and reversible, "
     "so we stored a readable note on every decision and built both the Held by AI queue and the AI approvals "
     "list with take-down."),
    ("qa", "What would you do with more time?",
     "Retrain the router on real data using admin corrections, add e-mail and push notifications, a live "
     "payment gateway, object storage for files, and deploy with HTTPS, backups and monitoring."),
])

# ======================================================================================
# Renderers
# ======================================================================================
INLINE = re.compile(r"(\*\*.+?\*\*|`.+?`)")


def md_render(blocks: list[tuple], title: str, intro: list[str]) -> str:
    out = [f"# {title}", ""]
    out += intro + [""]
    step_no = 0
    for b in blocks:
        kind = b[0]
        if kind == "h1":
            out += [f"## {b[1]}", ""]
        elif kind == "h2":
            out += [f"### {b[1]}", ""]
        elif kind == "h3":
            out += [f"#### {b[1]}", ""]
        elif kind == "p":
            out += [b[1], ""]
        elif kind == "bullets":
            out += [f"- {x}" for x in b[1]] + [""]
        elif kind == "steps":
            out += [f"{i}. {x}" for i, x in enumerate(b[1], 1)] + [""]
        elif kind == "table":
            hdr, rows = b[1], b[2]
            out.append("| " + " | ".join(hdr) + " |")
            out.append("|" + "|".join("---" for _ in hdr) + "|")
            for r in rows:
                out.append("| " + " | ".join(str(c).replace("|", "\\|") for c in r) + " |")
            out.append("")
        elif kind == "img":
            out += [f"![{b[2]}]({b[1]})", f"*{b[2]}*", ""]
        elif kind == "code":
            out += ["```", b[1], "```", ""]
        elif kind == "qa":
            step_no += 1
            out += [f"**Q{step_no}. {b[1]}**", "", b[2], ""]
    return "\n".join(out).rstrip() + "\n"


def add_runs(par, text: str, size: float | None = None):
    for part in INLINE.split(text):
        if not part:
            continue
        if part.startswith("**") and part.endswith("**"):
            r = par.add_run(part[2:-2])
            r.bold = True
        elif part.startswith("`") and part.endswith("`"):
            r = par.add_run(part[1:-1])
            r.font.name = "Consolas"
            r.font.size = Pt(10)
        else:
            r = par.add_run(part)
        if size:
            r.font.size = Pt(size)


def shade(cell, hex_fill: str):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_fill)
    tc_pr.append(shd)


def toc(doc):
    p = doc.add_paragraph()
    run = p.add_run()
    for tag, text in (("begin", None), (None, 'TOC \\o "1-2" \\h \\z \\u'), ("separate", None)):
        if tag:
            el = OxmlElement("w:fldChar")
            el.set(qn("w:fldCharType"), tag)
        else:
            el = OxmlElement("w:instrText")
            el.set(qn("xml:space"), "preserve")
            el.text = text
        run._r.append(el)
    hint = p.add_run("Right-click here and choose \"Update Field\" to build the table of contents.")
    hint.italic = True
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    hint._r.append(end)


def docx_render(doc, blocks: list[tuple], fig_counter: list[int]):
    qn_no = 0
    for b in blocks:
        kind = b[0]
        if kind == "h1":
            doc.add_heading(b[1], level=1)
        elif kind == "h2":
            doc.add_heading(b[1], level=2)
        elif kind == "h3":
            doc.add_heading(b[1], level=3)
        elif kind == "p":
            add_runs(doc.add_paragraph(), b[1])
        elif kind == "bullets":
            for x in b[1]:
                add_runs(doc.add_paragraph(style="List Bullet"), x)
        elif kind == "steps":
            for x in b[1]:
                add_runs(doc.add_paragraph(style="List Number"), x)
            # restart numbering for the next list
            doc.add_paragraph().paragraph_format.space_after = Pt(0)
        elif kind == "table":
            hdr, rows = b[1], b[2]
            t = doc.add_table(rows=1, cols=len(hdr))
            t.style = "Table Grid"
            t.alignment = WD_TABLE_ALIGNMENT.CENTER
            for i, h in enumerate(hdr):
                c = t.rows[0].cells[i]
                c.text = ""
                add_runs(c.paragraphs[0], f"**{h}**", size=10)
                shade(c, "E8EEF8")
            for r in rows:
                cells = t.add_row().cells
                for i, v in enumerate(r):
                    cells[i].text = ""
                    add_runs(cells[i].paragraphs[0], str(v), size=10)
            doc.add_paragraph()
        elif kind == "img":
            path = os.path.join(HERE, b[1])
            if os.path.exists(path):
                fig_counter[0] += 1
                doc.add_picture(path, width=Inches(6.3))
                doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
                cap = doc.add_paragraph()
                cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
                r = cap.add_run(f"Figure {fig_counter[0]}: {b[2]}")
                r.italic = True
                r.font.size = Pt(10)
                r.font.color.rgb = RGBColor(0x55, 0x5B, 0x66)
        elif kind == "code":
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Inches(0.2)
            r = p.add_run(b[1])
            r.font.name = "Consolas"
            r.font.size = Pt(9)
        elif kind == "qa":
            qn_no += 1
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.keep_with_next = True
            add_runs(p, f"**Q{qn_no}. {b[1]}**")
            add_runs(doc.add_paragraph(), b[2])
        elif kind == "break":
            doc.add_page_break()


def centred(doc, text, size=12, bold=False, color=None):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(text)
    r.font.size = Pt(size)
    r.bold = bold
    if color:
        r.font.color.rgb = RGBColor.from_string(color)


def build_docx(path: str):
    doc = Document()
    st = doc.styles["Normal"]
    st.font.name = "Calibri"
    st.font.size = Pt(11)
    st.paragraph_format.space_after = Pt(6)
    st.paragraph_format.line_spacing = 1.12
    for s in doc.sections:
        s.left_margin = s.right_margin = Inches(1)
        s.top_margin = s.bottom_margin = Inches(0.9)

    for _ in range(4):
        doc.add_paragraph()
    centred(doc, "UniServe", 30, True, "2B5FD0")
    centred(doc, "Smart University Campus Services Platform", 16, True)
    centred(doc, "Final Project Report and Viva Preparation", 13, False, "555B66")
    doc.add_paragraph()
    centred(doc, "Full Stack Web Development Lab (CS-301L)", 13)
    centred(doc, "Department of Computer Science", 12)
    centred(doc, "Faculty of Computing & Artificial Intelligence, Air University Islamabad", 12)
    doc.add_paragraph()
    centred(doc, "Group members", 13, True)
    for name, reg, _ in TEAM:
        centred(doc, f"{name}  ({reg})", 12)
    doc.add_paragraph()
    centred(doc, "Instructor: Mr. Abdullah", 12)
    centred(doc, f"Submitted: {TODAY}", 12)
    doc.add_page_break()

    title = doc.add_paragraph()
    r = title.add_run("Contents")
    r.bold = True
    r.font.size = Pt(16)
    r.font.color.rgb = RGBColor(0x2B, 0x5F, 0xD0)
    toc(doc)
    doc.add_page_break()

    figs = [0]
    docx_render(doc, REPORT, figs)
    doc.add_page_break()
    docx_render(doc, VIVA, figs)
    doc.save(path)


def main():
    intro = [
        "**CS-301L Full Stack Web Development Lab · Air University Islamabad**  ",
        "Team: " + ", ".join(f"{n} ({r})" for n, r, _ in TEAM) + "  ",
        f"Instructor: Mr. Abdullah · Report date: {TODAY}",
        "",
        "The viva guide is in [VIVA_PREPARATION.md](VIVA_PREPARATION.md). The Word version of this report, with "
        "all screenshots and diagrams, is `UniServe_Final_Report_CS301L.docx` in this folder.",
    ]
    with open(os.path.join(HERE, "FINAL_REPORT.md"), "w", encoding="utf-8") as f:
        f.write(md_render(REPORT, "UniServe: Final Project Report", intro))
    with open(os.path.join(HERE, "VIVA_PREPARATION.md"), "w", encoding="utf-8") as f:
        f.write(md_render(VIVA[1:], "UniServe: Viva Preparation",
                          ["Short answers to the questions examiners are most likely to ask, plus a demo script. "
                           "Full details are in [FINAL_REPORT.md](FINAL_REPORT.md)."]))
    out = os.path.join(HERE, "UniServe_Final_Report_CS301L.docx")
    build_docx(out)
    for n in ("FINAL_REPORT.md", "VIVA_PREPARATION.md", "UniServe_Final_Report_CS301L.docx"):
        p = os.path.join(HERE, n)
        print(f"wrote {n} ({os.path.getsize(p):,} bytes)")


if __name__ == "__main__":
    main()
