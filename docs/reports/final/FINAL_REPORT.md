# UniServe: Final Project Report

**CS-301L Full Stack Web Development Lab · Air University Islamabad**  
Team: Muhammad Farooq (242751), Mohib Ur Rehman (242724), Urwa Imran (242703)  
Instructor: Mr. Abdullah · Report date: 21 December 2026

The viva guide is in [VIVA_PREPARATION.md](VIVA_PREPARATION.md). The Word version of this report, with all screenshots and diagrams, is `UniServe_Final_Report_CS301L.docx` in this folder.

## 1. Executive summary

**UniServe** is a full-stack web platform that brings a university's everyday campus services into one place: complaints, facility bookings, maintenance, transport, car-pooling, lost and found, campus events with paid tickets, past papers, teacher reviews, announcements and notifications. Students, faculty, department officers and administrators each get a dashboard built for their job.

The platform's main idea is that **the AI does the first pass so people don't have to**. Every submission is screened the moment it arrives. Clean content goes live automatically, and only suspicious content (spam, abuse, gibberish, ads) is held for an administrator. Complaints are also routed to the right department by a Naive Bayes text classifier trained on 550 labelled complaints (91% test accuracy).

| Item | Final state |
|---|---|
| Stack | React 19 + Vite + Redux Toolkit + TanStack Query · NestJS 12 + TypeORM · PostgreSQL 16 |
| Size | 20 API modules, 128 REST endpoints, 23 database tables, 10 migrations, 30+ screens |
| Roles | Student, Faculty, Department officer, Administrator (enforced on server and in the UI) |
| Sign-in | E-mail and password, or **Continue with Google**; forgotten passwords are reset through an e-mailed one-time link |
| AI | Complaint routing (TF-IDF + Multinomial Naive Bayes), duplicate detection, spam/abuse screening for 7 kinds of content, booking auto-approval |
| Quality | Backend 56/56 unit + 25/25 end-to-end tests, frontend 17/17 tests, 0 lint errors, type-check clean, production builds pass |
| Security | 0 known vulnerable packages (npm audit), access-control probe passed, OWASP Top-10 controls listed in section 11 |
| Database | Connected and verified through GET /api/health; all 10 migrations applied; entity definitions match the live schema |

## 2. Introduction

### 2.1 Problem

Campus services at most universities run on paper forms, WhatsApp groups and email. Students cannot see what happened to a complaint, rooms get double-booked, transport is arranged by phone, and staff have no shared view of their workload. Moderating student-posted content by hand does not scale.

### 2.2 Solution

UniServe gives every user one sign-in and one dashboard. Each request has a status, an owner, a history and notifications. An AI layer screens and routes work automatically, so administrators only handle the exceptions.

### 2.3 Objectives

- A responsive React web app with role-based dashboards and protected routes.
- A secure NestJS REST API with JWT authentication, role-based access control and validated input.
- A normalised PostgreSQL schema managed through versioned migrations.
- AI for complaint routing, duplicate detection and automatic content moderation.
- Automated tests, linting and a GitHub Actions CI pipeline.

### 2.4 Scope

In scope: the web client, the REST API, the database, the AI module, a simulated Raast payment flow for paid events, and documentation. Out of scope: native mobile apps, a live payment gateway, production e-mail delivery and cloud hosting.

## 3. Requirements and how they were met

Every functional requirement from the proposal is implemented. Requirements added during development are marked **+**.

| ID | Requirement | Where it lives | Status |
|---|---|---|---|
| FR-01 | Registration (name, email, registration ID, password) | auth module · RegisterPage | Done |
| FR-02 | Login / logout with JWT | auth module · LoginPage · axios interceptor | Done |
| FR-03 | Profile management | users module · ProfilePage | Done |
| FR-04 | Complaint submission with attachments | complaints module · ComplaintsPage | Done |
| FR-05 | AI department routing with confidence | AiService.classifyComplaint | Done |
| FR-06 | Status workflow | COMPLAINT_STATUS_TRANSITIONS (server-enforced) | Done |
| FR-07 | Comments and status history | complaint_comments, complaint_status_history | Done |
| FR-08 | Facility booking without conflicts | bookings module (overlap check in a transaction) | Done |
| FR-09 | Maintenance requests | maintenance module · MaintenancePage | Done |
| FR-10 | Targeted announcements | announcements module (by role / department) | Done |
| FR-11 | Notifications on status changes | notifications module · bell + NotificationsPage | Done |
| FR-12 | Search, filter, sort, paginate | PaginationDto on every list endpoint | Done |
| FR-13 | Analytics | dashboard module · charts on every dashboard | Done |
| FR-14 | Admin management | users, departments, facilities, manual routing | Done |
| FR-15 | Past papers | past-papers module · in-portal viewer | Done |
| FR-16 | Teacher reviews with averages | teacher-reviews module (student identity hidden) | Done |
| FR-17 | Event booking, capacity, waitlist | events module · Raast payments · ticket slip | Done |
| + | Transport requests and shuttle routes | transport module · TransportPage | Done |
| + | Car-pooling ride posts | commute module | Done |
| + | Lost and found with claims | lost-found module | Done |
| + | Officer duties assigned by faculty/admin | duties module · DutiesPage · MyDutiesCard | Done |
| + | AI auto-approval, admin checks only held items | AiService.autoModerate · moderation module | Done |
| + | SLA tracking for complaints | SlaService (hourly cron) | Done |

| NFR | Target | How it is met |
|---|---|---|
| Performance | ~500 ms per normal request | Paginated lists, indexed foreign keys, in-process AI (no external call); health check reports DB latency |
| Security | Hashed passwords, protected APIs, validated input | See section 11 |
| Usability | Responsive, accessible | Tailwind responsive layouts, dark mode, labelled form fields, aria-live toasts, keyboard-usable dialogs |
| Maintainability | Modular design | One NestJS module per feature; shared DTOs, guards, decorators |
| Reliability | Transactions and constraints | Booking writes in a transaction with row locks; foreign keys and unique constraints in the schema |

## 4. Technology stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 19, TypeScript, Vite 8 | Component model, fast dev server and builds |
| Routing | React Router 7 | Nested layouts, protected and role-gated routes |
| State | Redux Toolkit (auth, UI) + TanStack Query (server data) | Redux for session state; Query handles caching, refetching and loading states |
| Forms | react-hook-form + zod, shared validators | Same rules as the server, instant feedback |
| Styling | Tailwind CSS 3, CSS variables, dark mode | Consistent design tokens |
| Charts | Recharts | Dashboard analytics |
| Backend | NestJS 12 (Node 24, ESM, TypeScript) | Modules, dependency injection, guards, pipes |
| ORM | TypeORM 1.x with migrations | Entities in TypeScript, versioned schema changes |
| Database | PostgreSQL 16 | Relational integrity, enums, JSONB, UUIDs |
| Auth | Passport JWT, bcrypt (10 rounds), SHA-256 hashed refresh tokens | Stateless access, revocable sessions |
| Security | Helmet, CORS allow-list, @nestjs/throttler, class-validator | OWASP controls |
| AI | Python + scikit-learn (training), TypeScript (inference) | Train offline, ship a JSON model, no runtime Python needed |
| Docs | Swagger / OpenAPI at /api/docs | Interactive API testing |
| Testing | Jest + Supertest (backend), Vitest (frontend) | Unit and end-to-end |
| CI | GitHub Actions | Lint, test, e2e and build on every push |

## 5. System architecture

UniServe is a classic three-tier application. The React single-page app talks to the NestJS API over JSON; the API is the only thing that touches PostgreSQL. The AI model is trained in Python ahead of time and exported to JSON, which the API loads at start-up and runs in-process.

![System architecture](diagrams/architecture.png)
*System architecture*

### 5.1 What happens on every request

Each API call passes through the same pipeline before it reaches feature code. Each stage can stop the request with its own status code, which makes failures easy to diagnose.

![Request pipeline and the error each stage can return](diagrams/request-pipeline.png)
*Request pipeline and the error each stage can return*

| Stage | What it does | Fails with |
|---|---|---|
| Helmet + CORS | Security headers; only the configured frontend origin may call the API | blocked by browser |
| ThrottlerGuard | 120 requests/min per client; login, register and reset limited to 10/min | 429 |
| JwtAuthGuard | Global: every route needs a valid access token unless marked @Public() | 401 |
| RolesGuard | @Roles(...) and @MembersOnly() limit routes to certain roles | 403 |
| ValidationPipe | DTOs with class-validator; whitelist + forbidNonWhitelisted strip and reject unknown fields (stops mass-assignment) | 400 |
| Service | Ownership checks: users only see and change their own records | 404 |
| TypeORM | Parameterised queries only, no string-built SQL | - |

### 5.2 Code organisation

```
backend/src/
  auth/  users/  departments/  facilities/          identity and reference data
  complaints/  bookings/  maintenance/  transport/  commute/  lost-found/
  events/  past-papers/  teacher-reviews/  announcements/  notifications/
  duties/  moderation/  dashboard/  ai/  health/     cross-cutting features
  common/    guards, decorators (@Roles, @Public, @MembersOnly, @CurrentUser), enums, DTOs
  database/  entities (23), migrations (9), seeds
frontend/src/
  api/        one typed client per backend module (axios)
  pages/      dashboard/ (14 pages)  admin/ (9 pages)  auth + landing
  features/   landing sections, duties card, shared feature widgets
  components/ ui kit (Button, Badge, Modal, ...)  layouts/  hooks/  store/  utils/
```

## 6. Roles and permissions

Roles are stored on the user and checked on the server for every request. The frontend mirrors the same rules so people only see what they can use, but it is never the line of defence.

| Capability | Student | Faculty | Officer | Admin |
|---|---|---|---|---|
| Submit complaints, bookings, maintenance, transport, ride posts | Yes | Yes | Yes | No (reviews only) |
| Upload past papers / register for events | Yes | Yes | Yes | No |
| Write teacher reviews | Yes | No | No | No |
| Work on complaints/maintenance of own department | No | No | Yes | Yes |
| Assign duties to officers | No | Yes | No | Yes |
| Receive and complete duties | No | No | Yes | No |
| Release or reject AI-held content, take down AI approvals | No | No | No | Yes |
| Approve bookings, verify event payments | No | No | No | Yes |
| Post announcements; manage users, departments, facilities | No | No | No | Yes |

Administrators are reviewers, not participants: the `@MembersOnly()` decorator blocks them from creating complaints, bookings and other member content, and the frontend sends them to the separate admin console (/admin) instead of the member dashboard.

## 7. Project flow, end to end

### 7.1 Visitor: landing, registration and sign-in

1. The landing page explains the platform and shows a live preview of the AI feed.
2. Register: name, university e-mail, registration ID and a strong password (8-72 chars, upper, lower, digit). Public sign-up always creates a STUDENT; other roles are created by an admin.
3. Login returns a 1-hour **access token** and a 7-day **refresh token**. The refresh token is stored in the database only as a SHA-256 hash and is rotated on every use.
4. The axios client attaches the access token to every call. On a 401 it refreshes once and retries; if that fails the user is signed out.
5. The app sends admins to /admin and everyone else to /dashboard.
6. **Continue with Google** (login and register pages): Google's own sign-in pop-up returns a signed **ID token**. The browser posts it to `POST /api/auth/google`; the server verifies the signature, expiry and audience (our client ID) with `google-auth-library` and accepts only verified Google e-mails. A new e-mail becomes a STUDENT account; an existing account with the same e-mail is linked to that Google ID. From then on it is a normal UniServe session with our own JWTs. No Google password or client secret ever reaches our server.
7. **Forgot password:** the user enters their e-mail and always sees the same reply, whether or not the account exists, so e-mails cannot be probed. If it exists, a reset link valid for 15 minutes is e-mailed through SMTP (nodemailer). The link's token is signed with a key that includes the current password hash, so it stops working as soon as it is used. Without SMTP settings (development), the e-mail is written to the server log instead.

![Landing page with the live AI preview](screens/01-landing.png)
*Landing page with the live AI preview*

![Login page with Continue with Google and demo accounts](screens/02-login.png)
*Login page with Continue with Google and demo accounts*

### 7.2 Student

The overview shows the student's open items, recent complaints and quick actions.

![Student overview](screens/11-student-overview.png)
*Student overview*

#### Complaint

1. The student writes a title and description and can attach files.
2. The AI screens the text. Spam is held for the admin and not routed.
3. Clean complaints are classified: if the model is at least 65% confident, the complaint goes straight to that department; otherwise it waits for manual routing.
4. The AI also compares the text with open complaints in the same department and records a possible duplicate (cosine similarity above 0.75).
5. Officers move it through the workflow; each change is recorded in the history and notifies the student. An hourly SLA job flags complaints that pass their deadline.

![Student complaints with status and routing](screens/12-student-complaints.png)
*Student complaints with status and routing*

#### Facility booking

1. The booking wizard shows the facility, the next 14 days, and half-hour start times already marked free, booked or past.
2. The server re-checks everything: opening hours, at most 4 hours, at most 120 days ahead, and no overlap with another approved or pending booking (checked inside a transaction).
3. The AI screens the purpose. A clean booking is approved immediately; anything flagged, and every recurring series, waits for the admin.

![Bookings with the slot picker](screens/13-student-bookings.png)
*Bookings with the slot picker*

#### Events and paid tickets

1. Free event: register, or join the waitlist if the event is full.
2. Paid event: the registration becomes PAYMENT_PENDING; the student pays by Raast and submits the reference, which moves it to AWAITING_APPROVAL.
3. The admin matches the reference and approves; the student gets a ticket slip with a barcode to download or print.

![Campus events](screens/15-student-events.png)
*Campus events*

#### Past papers, teacher reviews, transport and more

- **Past papers:** upload a photo or PDF (up to about 4 MB) with course, semester and year; the AI screens the title and notes; others browse, filter and open papers in the built-in viewer.
- **Teacher reviews:** star rating plus a comment, screened by the AI; the student's identity is never returned by the API.
- **Transport:** request a vehicle with at least the minimum notice; a department officer or the admin approves or rejects it. Shuttle routes are listed for everyone.
- **Car-pooling, lost and found, maintenance:** post, browse, claim and track, all screened by the AI.

![Past papers](screens/14-student-past-papers.png)
*Past papers*

![Teacher reviews](screens/17-student-teacher-reviews.png)
*Teacher reviews*

![Transport requests](screens/16-student-transport.png)
*Transport requests*

### 7.3 Department officer

1. The officer's overview shows open work in their department, items assigned to them, overdue items, and a My duties card.
2. They take complaints and maintenance jobs through their workflows, adding comments.
3. Duties assigned by faculty or the admin appear with priority and due date. The officer starts a duty and marks it done with a short report, which notifies whoever assigned it.

![Officer overview with the My duties card](screens/18-officer-overview.png)
*Officer overview with the My duties card*

![Officer duties](screens/19-officer-duties.png)
*Officer duties*

### 7.4 Faculty

Faculty use the member dashboard like students. They can also assign duties to officers. The server checks that the assignee is an active officer and that the due date is in the future, and faculty see only the duties they assigned.

### 7.5 Administrator

1. The admin dashboard is a to-do list: items held by the AI, bookings and payments waiting, items never screened, and open officer duties, followed by campus analytics.
2. **Held by AI** is the one queue an admin must check: "Not spam, publish" or "Reject". Approving a held complaint routes it to its predicted department.
3. **AI approvals** lists what the AI published in the last 7 days, so the admin can take down a mistake.
4. Approve or reject held bookings, verify Raast payments, manage transport, assign officer duties, post announcements, and manage users, departments and facilities.

![Admin dashboard](screens/03-admin-dashboard.png)
*Admin dashboard*

![Held by AI: the only moderation queue](screens/04-admin-held-by-ai.png)
*Held by AI: the only moderation queue*

![AI approvals: what the AI published on its own](screens/05-admin-ai-approvals.png)
*AI approvals: what the AI published on its own*

![Admin bookings](screens/06-admin-bookings.png)
*Admin bookings*

![Events and ticket payments](screens/07-admin-events-tickets.png)
*Events and ticket payments*

![Officer duties (admin view)](screens/09-admin-duties.png)
*Officer duties (admin view)*

## 8. AI module

### 8.1 Complaint routing

| Aspect | Detail |
|---|---|
| Problem | Send each complaint to the right department without a person reading it |
| Dataset | 550 labelled complaints (ai/complaints.csv) across 5 departments: Administration, IT, Maintenance, Security, Transport |
| Features | Lower-cased, cleaned text → TF-IDF vectors (unigrams, up to 1,000 features; 279 terms kept) |
| Model | Multinomial Naive Bayes (scikit-learn), compared against logistic regression in ai/train.py |
| Evaluation | 80/20 split: 440 train, 110 test. Accuracy 90.9%. Per class: Administration 100%, IT 100%, Maintenance 90.9%, Transport 90.9%, Security 72.7% |
| Deployment | Vocabulary, IDF weights, class priors and feature log-probabilities exported to ai/model/model.json; AiService repeats the same maths in TypeScript. parity_test_cases.json checks that both give the same answer |
| Decision rule | Confidence ≥ 0.65 → route automatically; below that → "needs manual routing" on the admin dashboard |
| Duplicates | Cosine similarity of TF-IDF vectors against open complaints in the same department; > 0.75 is noted in the complaint history |

Why Naive Bayes? It trains in seconds on a small dataset, works well with word counts, gives a probability for every class (our confidence score), and is simple enough to re-implement exactly in TypeScript, so the API needs no Python at runtime.

### 8.2 Automatic moderation

Every piece of member content passes through `AiService.autoModerate(title, body)`. It adds up weighted signals and holds anything that scores 0.45 or more.

| Signal | Weight | Example |
|---|---|---|
| Spam keywords (each) | +0.25 | "free money", "click here", "crypto" |
| Two or more links / a link shortener | +0.30 / +0.20 | bit.ly, tinyurl |
| Mostly capital letters | +0.25 | "BUY NOW CHEAP NOTES" |
| A character repeated 6+ times | +0.20 | "!!!!!!" |
| Abusive language (English + Roman Urdu) | +0.50 | one hit is enough to hold |
| Promotion / WhatsApp lures | +0.30 | "dm me", "join my group" |
| Gibberish (long words with almost no vowels) | +0.45 | "asdfghjkl qwrtzxcv" |
| One word repeated across most of the text | +0.30 | "good good good good ..." |

![How every submission is screened](diagrams/ai-moderation-flow.png)
*How every submission is screened*

The result is stored with the item: status (APPROVED or SPAM), a spam score, a readable note ("Auto-approved by AI: ..." or "Held by AI: ...") and the time it was reviewed. Because the rules are transparent, the admin can always see why something was held.

## 9. Database design

![Core tables and relationships](diagrams/data-model.png)
*Core tables and relationships*

- **23 tables**, UUID primary keys, created/updated timestamps, PostgreSQL enums for statuses, roles and priorities, and JSONB for audit metadata.
- **Third normal form:** comments, status history, attachments and registrations each have their own table; users reference departments by foreign key instead of repeating names.
- **Integrity:** foreign keys with suitable ON DELETE rules, unique constraints (e-mail, registration ID, department name, one registration per user per event, unique payment reference), and indexes on the columns lists filter by.
- **Migrations:** the schema is only changed through 9 versioned TypeORM migrations (`npm run migration:run`); `synchronize` is off.

| Migration | What it adds |
|---|---|
| 1702512000000 InitialSchema | Users, departments, complaints, comments, history, bookings, facilities, maintenance, announcements, notifications, attachments, audit log, refresh tokens |
| 1702600000000 AddCampusModules | Past papers, teacher reviews |
| 1702700000000 ModerationAndEvents | Moderation columns, campus events, registrations |
| 1702800000000 EventPayments | Raast payment fields and statuses |
| 1702900000000 PastPaperFileUrlText | Store uploaded files as text (data URLs) |
| 1703000000000 CampusServicesExpansion | Transport, bus routes, ride posts, lost and found |
| 1703100000000 StudentExperience | Past-paper comments, booking recurrence, extra fields |
| 1703200000000 AiAutoModerationAndDuties | Complaint moderation columns, booking AI note, officer_duties |
| 1703200000001 AutoApproveAiBacklog | Moves the old AI_APPROVED state to APPROVED |

### 9.1 Connection check (final phase)

- `GET /api/health` (public) runs `SELECT 1` and asks TypeORM for pending migrations. It returns `{status: "ok", database: "connected", migrationsPending: false, dbLatencyMs, uptimeSeconds}`, or HTTP 503 if the database is unreachable. It exposes no configuration or secrets.
- All 10 migrations show as applied.
- TypeORM's schema diff was used to compare the entity classes with the live database. Column types, lengths, enum names and UUID foreign keys in 9 entities were corrected so the code describes the real schema exactly; the only remaining differences are constraint names.

![Complaint lifecycle (server-enforced)](diagrams/complaint-lifecycle.png)
*Complaint lifecycle (server-enforced)*

| Priority | First response | Resolution deadline |
|---|---|---|
| Urgent | 1 hour | 24 hours |
| High | 4 hours | 48 hours |
| Medium | 8 hours | 72 hours |
| Low | 24 hours | 120 hours |

## 10. API design

REST over JSON under the `/api` prefix, documented with Swagger at `/api/docs`. Lists accept `page`, `limit`, `search`, `sortBy`, `sortOrder` and module-specific filters, and return `{data, meta: {total, page, limit, totalPages}}`.

| Module | Base path | Endpoints | Highlights |
|---|---|---|---|
| Auth | /auth | 8 | register, login, Google sign-in, refresh, logout, me, password-reset request / confirm |
| Users | /users | 8 | admin user management, profile update |
| Departments / Facilities | /departments, /facilities | 4 + 5 | reference data (admin-managed) |
| Complaints | /complaints | 13 | create, list, overdue, detail, status, assign, route, comments, feedback, reopen, attachments |
| Bookings | /bookings | 11 | create, recurring, availability slots, approve / reject, cancel |
| Events | /events | 17 | CRUD, register / cancel, Raast pay, approve / reject payment, slip, ticket |
| Past papers | /past-papers | 8 | upload, browse, view, comments |
| Teacher reviews | /teacher-reviews | 5 | submit, list, per-teacher summary |
| Maintenance | /maintenance | 5 | report, assign, update |
| Transport / Commute | /transport, /commute | 7 + 8 | vehicle requests, routes, ride posts |
| Lost & found | /lost-found | 6 | post, claim, resolve |
| Duties | /duties | 5 | officers, assign, list, update status, cancel |
| Moderation | /moderation | 5 | queue, held (spam), auto-approved, approve / reject (take down) |
| Announcements / Notifications | /announcements, /notifications | 4 + 4 | targeted posts, unread count |
| Dashboard / AI / Health | /dashboard, /ai, /health | 1 + 3 + 1 | role stats, classify, DB status |
| Total |  | 128 |  |

![Swagger / OpenAPI documentation](screens/20-swagger.png)
*Swagger / OpenAPI documentation*

## 11. Security

### 11.1 Controls in place

| Risk (OWASP 2021) | Control |
|---|---|
| A01 Broken access control | Global JWT guard; @Roles / @MembersOnly on every privileged route; services filter by owner and return 404 for other users' records; route guards in the UI |
| A02 Cryptographic failures | bcrypt (10 rounds) for passwords; refresh tokens stored only as SHA-256 hashes; JWT secret must be set and at least 24 characters or the API refuses to start |
| A03 Injection | TypeORM parameterised queries; DTO validation with whitelisting; React escapes output; event links must be http(s) |
| A04 Insecure design | Server-side state machines (complaints, bookings, payments, duties); admins cannot create member content; test-only payment simulator disabled in production |
| A05 Security misconfiguration | Helmet headers, CORS allow-list, no default DB password in code, docker-compose refuses to start without one |
| A06 Vulnerable components | npm audit: 0 vulnerabilities in backend and frontend |
| A07 Identification and authentication | Strong-password rule, 10 auth attempts per minute, constant-time login (a dummy hash is compared for unknown e-mails), reset tokens expire in 15 minutes and are single-use, password change signs out all sessions; Google ID tokens are checked for signature, audience and a verified e-mail |
| A08 Data integrity | Booking conflicts checked in a transaction with row locks; unique payment references; migrations under version control |
| A09 Logging and monitoring | Audit log table, status history, structured Nest logger, health endpoint |
| A10 SSRF | The server never fetches user-supplied URLs |

### 11.2 Final security audit: what was found and fixed

| Finding | Risk | Fix |
|---|---|---|
| Database password fallback hard-coded in database.config.ts and data-source.ts | High | Removed; the app now fails fast if DATABASE_PASSWORD is missing |
| docker-compose.yml shipped a default Postgres password | Medium | Uses ${DATABASE_PASSWORD:?...} so it must come from .env |
| .env.example contained a real-looking password | Medium | Replaced with a placeholder (change-me). The old value is still in git history, so it should be changed if it was ever real |
| Raast payment simulator reachable in any environment | Medium | Returns 404 when NODE_ENV=production |
| 19 moderate advisories in dev dependencies (minimatch/glob ReDoS) | Low | npm overrides to patched versions; npm audit now reports 0 |
| No way to verify the database connection at runtime | Low | Added GET /api/health |

### 11.3 Access-control probe (run against the live API)

| Attempt | Expected | Result |
|---|---|---|
| Student B reads, comments on, or cancels Student A's complaint / booking, or opens A's event ticket | Denied | 404 (pass) |
| Student B marks Student A's notification read | Denied | 404 (pass) |
| Student calls moderation, booking approval or user list | Denied | 403 (pass) |
| No token / forged token | Denied | 401 (pass) |
| Register with role: ADMIN in the body | Rejected | 400 (pass) |
| SQL injection string in search | Harmless | 200 with no data leak (pass) |

## 12. Testing and quality

| Check | Command | Result |
|---|---|---|
| Backend unit tests (AI, auth incl. Google sign-in and reset e-mails, bookings, complaints) | npm test | 56 / 56 passed, 4 suites |
| Backend end-to-end tests (real HTTP + test DB) | npm run test:e2e | 25 / 25 passed |
| Frontend tests (shared validators) | npx vitest run | 17 / 17 passed |
| Backend lint | npx eslint "{src,test}/**/*.ts" | 0 problems |
| Frontend lint | npm run lint (oxlint) | 0 errors, 21 advisory warnings |
| Type checking | npx tsc --noEmit (both apps) | clean |
| Production builds | npm run build (both apps) | pass; pages code-split, no chunk over 500 kB |
| Dependency audit | npm audit (both apps) | 0 vulnerabilities |
| Database | GET /api/health | connected, 0 pending migrations |

### 12.1 Manual test cases (browser)

| ID | Scenario | Expected | Result |
|---|---|---|---|
| TC-01 | Admin logs in | Lands on /admin; /dashboard/* redirects to /admin | Pass |
| TC-02 | Wrong password | Generic error, no hint whether the e-mail exists | Pass |
| TC-03 | Student submits a clean complaint | Routed to the predicted department | Pass |
| TC-04 | Student submits gibberish | Held by AI, not routed, admin notified | Pass |
| TC-05 | Abusive teacher review | Held by AI; does not appear for other students | Pass |
| TC-06 | Book a free 2-hour slot | Approved immediately by the AI | Pass |
| TC-07 | Book an overlapping slot | Rejected with a conflict message | Pass |
| TC-08 | Paid event with Raast reference | Awaiting approval → admin approves → ticket | Pass |
| TC-09 | Admin assigns a duty with a past due date | Validation error | Pass |
| TC-10 | Officer starts then completes a duty | Report required; assigner notified | Pass |
| TC-11 | Admin releases a held item | Item is published and leaves the queue | Pass |
| TC-12 | Forgot password for a registered e-mail | Same neutral message; reset link e-mailed (logged in development) | Pass |
| TC-13 | Reset with a forged or already-used token | "Invalid or expired" error | Pass |
| TC-14 | Login page | Continue with Google button shown; a forged Google token is rejected (401) | Pass |
| TC-15 | Open an unknown URL | 404 page with a link back to the right dashboard | Pass |

### 12.2 Code clean-up in the final phase

- Backend lint brought to zero: removed `any` casts in tests, unused imports and variables, and a typed JWT expiry option.
- Frontend: pages that showed "time has passed" labels now use a small `useNow()` hook, so the labels update every minute and renders stay pure. The mobile menu now closes on navigation without an extra effect, and a phone-number regex no longer has redundant escapes.
- Entity classes aligned with the live schema (see 9.1).
- Unit tests were added for the AI moderation (clean, spam, abusive and gibberish input) and for booking auto-approval.
- Every page is now loaded on first visit (`React.lazy` + `Suspense`) and large libraries are split into their own cached files, so the first download fell from one 1.68 MB file to about 120 kB of app code plus shared libraries.
- Unknown URLs show a proper 404 page instead of silently redirecting to the home page.
- Ownership failures on bookings and event tickets now return 404 like the rest of the API (they returned 403, which revealed that the record exists); an end-to-end test covers it.
- The remaining 21 frontend warnings are advisory React Compiler hints (data loading inside effects, hook dependency lists, files that export both components and helpers). They do not affect behaviour and are left as they are.

## 13. Running, CI and deployment

### 13.1 Run locally

```
# 1. Database (PostgreSQL 16) - either a local install or Docker:
cd backend
cp .env.example .env          # set DATABASE_PASSWORD and a JWT_SECRET of 24+ characters
docker compose up -d          # optional: Postgres + pgAdmin

# 2. API
npm install
npm run migration:run
npm run seed                  # demo users, departments, facilities, sample data
npm run start:dev             # http://localhost:3000/api  (docs: /api/docs)

# 3. Web app
cd ../frontend
npm install
npm run dev                   # http://localhost:5173
```

### 13.2 Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request. Backend job: start a PostgreSQL service container, `npm ci`, write a CI-only .env, run migrations, ESLint, unit tests with coverage, end-to-end tests and the production build, then upload the coverage report. Frontend job: `npm ci`, lint, tests and build.

### 13.3 Configuration

| Variable | Purpose |
|---|---|
| DATABASE_HOST / PORT / USERNAME / PASSWORD / NAME | PostgreSQL connection (password is required) |
| JWT_SECRET, JWT_EXPIRATION | Token signing (secret required, 24+ chars); access token lifetime (1h) |
| CORS_ORIGIN | Comma-separated list of allowed frontend origins |
| THROTTLE_TTL, THROTTLE_LIMIT | Global rate limit window and count |
| NODE_ENV | production disables the payment simulator |
| GOOGLE_CLIENT_ID (and VITE_GOOGLE_CLIENT_ID) | OAuth client ID for Continue with Google; the button is hidden when it is not set |
| SMTP_HOST / PORT / SECURE / USER / PASSWORD, MAIL_FROM | Outgoing mail for password-reset links (e.g. Gmail with an app password) |
| FRONTEND_URL | Base of the link placed in reset e-mails |
| VITE_API_URL (frontend) | Base URL of the API |

## 14. Limitations

- Raast payments are verified by an admin matching references; there is no live bank integration.
- Notifications are in-app only; only password-reset links are e-mailed.
- The routing model is trained on 550 examples; Security is the weakest class (73%) and needs more data.
- The spam screen is rule-based. It is transparent and fast, but new kinds of spam need new rules.
- Uploaded papers are stored in the database as data URLs (about 4 MB each); object storage would scale better.

## 15. Future work

- Retrain the router on real complaints, using admin corrections as new labels (active learning).
- Replace or complement the spam rules with a trained toxicity model, keeping the readable notes.
- E-mail and push notifications for complaint and booking updates; a mobile app (React Native) sharing the same API.
- Live payment gateway; S3-compatible storage for files.
- Containerised deployment with HTTPS, backups and monitoring.

## 16. Conclusion

UniServe meets every functional and non-functional requirement in the proposal and adds transport, car-pooling, lost and found, officer duties and AI-first moderation. The final phase confirmed the database connection and schema, closed the remaining security gaps, brought the code to zero lint errors and passing tests, and documented the whole system. The result is a working, secure and maintainable platform, and a solid base for a real campus deployment.

## Appendix A. Team

| Member | Reg. ID | Main responsibilities |
|---|---|---|
| Muhammad Farooq | 242751 | Backend APIs, AI module, security, integration, architecture |
| Mohib Ur Rehman | 242724 | Frontend features, UI testing, documentation, demo support |
| Urwa Imran | 242703 | Database design, migrations, React dashboards, QA and Postman |

## Appendix B. Demo accounts (seed data, password: password123)

| Role | E-mail | Use it to show |
|---|---|---|
| Administrator | admin@uniserve.edu | Admin console, Held by AI, payments, duties |
| Student | muhammad.farooq@uniserve.edu | Complaints, bookings, events, papers, reviews |
| Student | ayesha.malik@uniserve.edu | A second student (access-control demo) |
| Officer (Maintenance) | sara.ahmed@uniserve.edu | Officer dashboard and duties |
| Officer (Transport) | fatima.noor@uniserve.edu | Transport approvals |

These accounts exist only in the seeded development database. Change or remove them before any real deployment.
