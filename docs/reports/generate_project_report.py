#!/usr/bin/env python3
"""Generate UniServe CS-301L project report (DOCX) per lab guidelines."""

from __future__ import annotations

import os
from datetime import date

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor
from docx.oxml.ns import qn
from docx.oxml import OxmlElement


OUT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_FILE = os.path.join(OUT_DIR, "UniServe_Project_Report_CS301L.docx")


def set_document_defaults(doc: Document) -> None:
    style = doc.styles["Normal"]
    style.font.name = "Times New Roman"
    style.font.size = Pt(12)
    style.paragraph_format.line_spacing = 1.15
    style.paragraph_format.space_after = Pt(6)


def add_page_break(doc: Document) -> None:
    doc.add_page_break()


def add_centered(doc: Document, text: str, size: int = 12, bold: bool = False) -> None:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.bold = bold


def add_heading(doc: Document, text: str, level: int = 1) -> None:
    doc.add_heading(text, level=level)


def add_para(doc: Document, text: str, bold: bool = False) -> None:
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.bold = bold


def add_bullets(doc: Document, items: list[str]) -> None:
    for item in items:
        doc.add_paragraph(item, style="List Bullet")


def add_table(doc: Document, headers: list[str], rows: list[list[str]]) -> None:
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    hdr = table.rows[0].cells
    for i, h in enumerate(headers):
        hdr[i].text = h
        for p in hdr[i].paragraphs:
            for r in p.runs:
                r.bold = True
    for row in rows:
        cells = table.add_row().cells
        for i, val in enumerate(row):
            cells[i].text = str(val)
    doc.add_paragraph()


def add_figure_placeholder(doc: Document, figure_no: str, caption: str, hint: str) -> None:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(f"[ {hint} — insert screenshot here ]")
    run.italic = True
    run.font.color.rgb = RGBColor(0x66, 0x66, 0x66)
    # Gray box via empty paragraph with border simulation (simple spacing)
    doc.add_paragraph()
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.add_run(f"Figure {figure_no}: {caption}").italic = True
    doc.add_paragraph()


def title_page(doc: Document) -> None:
    for _ in range(3):
        doc.add_paragraph()
    add_centered(doc, "UniServe", size=26, bold=True)
    add_centered(doc, "Smart University Campus Services Platform", size=16, bold=True)
    doc.add_paragraph()
    add_centered(doc, "Course: Full Stack Web Development Lab (CS-301L)", size=14)
    add_centered(doc, "Department of Computer Science", size=14)
    add_centered(
        doc,
        "Faculty of Computing & Artificial Intelligence — Air University Islamabad",
        size=14,
    )
    doc.add_paragraph()
    add_centered(doc, "Group Members", size=14, bold=True)
    members = [
        ("Muhammad Farooq", "242751"),
        ("Mohib Ur Rehman", "242724"),
        ("Urwa Imran", "242703"),
    ]
    for name, reg in members:
        add_centered(doc, f"{name}  ({reg})", size=13)
    doc.add_paragraph()
    add_centered(doc, "Instructor: Mr. Abdullah", size=13)
    add_centered(doc, "Semester: 5th Semester / Academic Year 2025–2026", size=13)
    add_centered(doc, f"Submission Date: {date.today().strftime('%d %B %Y')}", size=13)
    add_page_break(doc)


def build_report() -> Document:
    doc = Document()
    set_document_defaults(doc)
    title_page(doc)

    # 2 Abstract
    add_heading(doc, "2. Abstract", 1)
    add_para(
        doc,
        "Universities depend on fragmented channels—paper forms, emails, and informal messaging—to "
        "handle complaints, facility bookings, maintenance, announcements, events, past papers, and "
        "teacher feedback. This delays resolution, duplicates effort, and offers students no unified "
        "visibility. UniServe is a role-based full-stack web platform that consolidates these campus "
        "services for students, faculty, department officers, and administrators. The frontend is "
        "implemented in React with Redux Toolkit; the backend uses NestJS REST APIs with PostgreSQL "
        "and TypeORM migrations. Security is enforced through JWT authentication, bcrypt password "
        "hashing, and role-based guards on both API and routes."
    )
    add_para(
        doc,
        "A Multinomial Naive Bayes classifier with TF-IDF features, trained in Python and exported "
        "for use in NestJS, routes complaints to the correct department and supports AI-assisted "
        "spam moderation for user-submitted content. Additional modules include facility booking "
        "with calendar views, maintenance requests, admin-only announcements, moderated past papers "
        "with in-portal viewing, teacher reviews, and campus events with free or Raast-paid "
        "registration and downloadable PDF slips. Agile sprints, Git/GitHub, and GitHub Actions CI "
        "support iterative delivery. The implemented system meets the functional and non-functional "
        "requirements defined for the CS-301L lab project and provides a maintainable foundation "
        "for campus digital services."
    )
    add_page_break(doc)

    # 3 Introduction
    add_heading(doc, "3. Introduction", 1)
    add_heading(doc, "3.1 Background", 2)
    add_para(
        doc,
        "Modern campuses generate a high volume of service requests spanning IT, maintenance, "
        "transport, and academic support. Manual processes increase response time and reduce "
        "accountability. A centralized digital platform improves traceability, SLA visibility, "
        "and student satisfaction."
    )
    add_heading(doc, "3.2 Problem Statement", 2)
    add_para(
        doc,
        "Without an integrated system, students cannot track complaint status, book facilities "
        "conflict-free, or access moderated academic resources. Staff lack dashboards for triage "
        "and approval workflows. There is no automated routing of complaints to departments."
    )
    add_heading(doc, "3.3 Proposed Solution", 2)
    add_para(
        doc,
        "UniServe provides a single web application where authenticated users perform role-appropriate "
        "actions: students submit complaints, book rooms, register for events, upload past papers, "
        "and review teachers; officers manage departmental workloads; administrators moderate content, "
        "approve bookings and paid events, and publish announcements."
    )
    add_heading(doc, "3.4 Objectives", 2)
    add_bullets(
        doc,
        [
            "Develop a responsive React-based web platform with protected dashboards.",
            "Implement secure authentication and authorization (JWT, RBAC).",
            "Provide RESTful NestJS APIs backed by PostgreSQL.",
            "Integrate AI for complaint department routing and content moderation.",
            "Support facility booking, maintenance, announcements, events, past papers, and teacher reviews.",
            "Apply validation, testing, and CI/CD via GitHub Actions.",
        ],
    )
    add_heading(doc, "3.5 Scope", 2)
    add_para(doc, "In scope: web application (student/staff/admin), REST API, database migrations, "
             "AI module, simulated Raast payment for paid events, and documentation.")
    add_para(doc, "Out of scope: native mobile apps, production payment gateway integration, "
             "real-time video, and full email/SMTP production deployment.")
    add_heading(doc, "3.6 Target Users", 2)
    add_table(
        doc,
        ["Role", "Description"],
        [
            ["Student", "Submit complaints, bookings, reviews; register for events; browse past papers"],
            ["Faculty/Staff", "Similar to student; may create events and upload papers where permitted"],
            ["Department Officer", "Manage assigned complaints and maintenance within department"],
            ["Administrator", "Full moderation, facilities, bookings approval, announcements, event payments"],
        ],
    )
    add_page_break(doc)

    # 4 Existing systems
    add_heading(doc, "4. Existing System / Related Solutions", 1)
    add_table(
        doc,
        ["Feature", "Manual/Email", "Generic LMS", "UniServe (Proposed)"],
        [
            ["Authentication", "Partial", "Yes", "Yes (JWT)"],
            ["Role dashboards", "No", "Limited", "Yes"],
            ["Complaint workflow", "Paper", "Limited", "Yes + AI routing"],
            ["Facility booking", "Manual register", "Rare", "Yes + calendar"],
            ["Content moderation", "No", "No", "Yes (AI + admin)"],
            ["Campus events + payment", "No", "No", "Yes (Raast flow)"],
            ["Past papers repository", "Folders", "Sometimes", "Yes (moderated)"],
        ],
    )
    add_page_break(doc)

    # 5 Requirements
    add_heading(doc, "5. Requirement Analysis", 1)
    add_heading(doc, "5.1 Functional Requirements", 2)
    fr_rows = [
        ("FR-01", "User registration", "Name, email, registration ID, password"),
        ("FR-02", "Login and logout", "JWT authentication with refresh tokens"),
        ("FR-03", "Profile management", "View profile via /auth/me"),
        ("FR-04", "Complaint submission", "Text with optional attachments"),
        ("FR-05", "AI routing", "Predict department and confidence"),
        ("FR-06", "Status workflow", "Submitted through Closed/Rejected/Reopened"),
        ("FR-07", "Comments and history", "Timestamped audit trail"),
        ("FR-08", "Facility booking", "Conflict prevention and approval"),
        ("FR-09", "Maintenance requests", "Assign and update status"),
        ("FR-10", "Announcements", "Admin-only posting"),
        ("FR-11", "Notifications", "In-app notifications"),
        ("FR-12", "Search and filtering", "Paginated lists with filters"),
        ("FR-13", "Analytics", "Admin overview metrics"),
        ("FR-14", "Admin management", "Moderation, facilities, bookings"),
        ("FR-15", "Past papers", "Upload, moderate, view/download"),
        ("FR-16", "Teacher reviews", "Ratings and department filters"),
        ("FR-17", "Event booking", "Free/paid events, Raast, barcode slip"),
    ]
    add_table(doc, ["ID", "Requirement", "Description"], fr_rows)
    add_heading(doc, "5.2 Non-Functional Requirements", 2)
    add_table(
        doc,
        ["ID", "Attribute", "Description"],
        [
            ("NFR-01", "Performance", "Normal API responses targeted around 500 ms under load"),
            ("NFR-02", "Security", "Hashed passwords, JWT, RBAC, validated DTOs"),
            ("NFR-03", "Usability", "Responsive UI, semantic HTML, accessible forms"),
            ("NFR-04", "Maintainability", "Modular NestJS feature modules"),
            ("NFR-05", "Reliability", "DB constraints, transactions for bookings"),
        ],
    )
    add_page_break(doc)

    # 6 Feasibility
    add_heading(doc, "6. Feasibility Analysis", 1)
    for title, body in [
        ("Technical Feasibility", "React, NestJS, and PostgreSQL are mature; team delivered working builds and migrations."),
        ("Economic Feasibility", "Open-source stack; development uses local PostgreSQL and GitHub free tier."),
        ("Operational Feasibility", "Role-based UI matches campus workflows; demo accounts support training."),
        ("Schedule Feasibility", "Four one-week sprints aligned with semester lab calendar."),
    ]:
        add_heading(doc, title, 2)
        add_para(doc, body)
    add_page_break(doc)

    # 7 Architecture
    add_heading(doc, "7. System Architecture", 1)
    add_para(
        doc,
        "The system follows a three-tier architecture: React SPA → NestJS REST API → PostgreSQL. "
        "The AI model is loaded as JSON by the NestJS AiModule. File content for past papers may be "
        "stored as data URLs or links in the database (text column). Admin moderation and event "
        "payment approval are server-side workflows."
    )
    add_figure_placeholder(
        doc,
        "1",
        "System Architecture Diagram",
        "React + Redux | NestJS API | PostgreSQL | AI JSON model",
    )
    add_para(
        doc,
        "Components: (1) Frontend — routing, protected routes, dashboards; (2) API Gateway layer — "
        "global prefix /api, ValidationPipe, JwtAuthGuard; (3) Domain modules — auth, complaints, "
        "bookings, events, past-papers, teacher-reviews, maintenance, announcements, notifications, "
        "facilities, moderation, AI; (4) Database — TypeORM entities and migrations."
    )
    add_page_break(doc)

    # 8 Use cases
    add_heading(doc, "8. Use Case Analysis", 1)
    add_heading(doc, "8.1 Actors", 2)
    add_bullets(doc, ["Student", "Faculty/Staff", "Department Officer", "Administrator", "System (AI)"])
    add_heading(doc, "8.2 Sample Use Cases", 2)
    add_table(
        doc,
        ["UC-ID", "Name", "Actor", "Summary"],
        [
            ("UC-01", "Login", "All users", "Authenticate and receive JWT"),
            ("UC-02", "Submit complaint", "Student", "Create complaint; AI suggests department"),
            ("UC-03", "Book facility", "Student", "Select slot; officer/admin approves"),
            ("UC-04", "Upload past paper", "Student", "Pending moderation; admin approves"),
            ("UC-05", "Register for paid event", "Student", "Raast payment; admin approves; PDF slip"),
            ("UC-06", "Moderate spam content", "Admin", "Review AI queue and spam folder"),
            ("UC-07", "Post announcement", "Admin", "Broadcast to campus roles"),
        ],
    )
    add_figure_placeholder(doc, "2", "Use Case Diagram", "UML use case diagram")
    add_page_break(doc)

    # 9 Design
    add_heading(doc, "9. System Design", 1)
    add_heading(doc, "9.1 Data Flow Diagram", 2)
    add_para(
        doc,
        "Level 0: User interacts with UniServe web client; client calls REST API; API reads/writes "
        "PostgreSQL and invokes AI for classification/moderation."
    )
    add_figure_placeholder(doc, "3", "Context-Level DFD", "DFD Level 0")
    add_heading(doc, "9.2 Entity Relationship Diagram", 2)
    add_para(doc, "Core entities include User, Department, Complaint, Booking, Facility, "
             "MaintenanceRequest, Announcement, Notification, PastPaper, TeacherReview, CampusEvent, "
             "EventRegistration, and related audit/history tables.")
    add_figure_placeholder(doc, "4", "ER Diagram", "See docs/database/erd.mmd or erd.md in repository")
    add_heading(doc, "9.3 Database Design", 2)
    add_table(
        doc,
        ["Entity", "Purpose", "Primary Key"],
        [
            ("users", "Accounts and roles", "id (UUID)"),
            ("complaints", "Issue tracking", "id"),
            ("bookings", "Facility reservations", "id"),
            ("past_papers", "Exam paper metadata + file", "id"),
            ("campus_events", "University/Islamabad events", "id"),
            ("event_registrations", "Registration + barcode/payment", "id"),
            ("teacher_reviews", "Student feedback", "id"),
        ],
    )
    add_heading(doc, "9.4 Normalization", 2)
    add_para(
        doc,
        "Schema follows 3NF: repeating groups removed (e.g., comments in separate table), partial "
        "dependencies avoided via single-column UUID keys, and transitive dependencies reduced by "
        "linking users to departments via foreign keys rather than denormalized department names "
        "on every record."
    )
    add_page_break(doc)

    # 10 UI
    add_heading(doc, "10. User Interface Design", 1)
    add_para(
        doc,
        "The UI uses a design system with CSS variables (brand-primary), dark/light theme, "
        "DashboardLayout with sidebar navigation, and AdminLayout for administrators. Key screens:"
    )
    screens = [
        ("5", "Landing Page", "Public marketing and login/register links"),
        ("6", "Login Page", "JWT login with optional demo chips"),
        ("7", "Student Dashboard Overview", "Module quick links"),
        ("8", "Complaints Page", "List and create complaints"),
        ("9", "Bookings Calendar", "Month view with day detail panel"),
        ("10", "Past Papers", "Course dropdown, camera/gallery upload, Open viewer"),
        ("11", "Events", "Free/Paid badges, Raast modal, ticket slip"),
        ("12", "Admin Content Review", "AI-approved queue"),
        ("13", "Admin Event Payments", "Approve paid registrations"),
    ]
    for i, (fig, name, desc) in enumerate(screens, start=5):
        add_figure_placeholder(doc, str(i), name, desc)
    add_page_break(doc)

    # 11 Frontend
    add_heading(doc, "11. Frontend Implementation", 1)
    add_para(
        doc,
        "Stack: React 19, React Router 7, Redux Toolkit (auth/ui slices), TanStack Query, Axios "
        "client with JWT interceptors, Tailwind CSS, Vite build. Components live under "
        "frontend/src/components/ui. ProtectedRoute guards /dashboard; RoleRoute guards /admin."
    )
    add_table(
        doc,
        ["Concern", "Implementation"],
        [
            ("Routing", "App.tsx nested routes for dashboard modules and admin"),
            ("State", "authSlice for user/tokens; uiSlice for toasts and sidebar"),
            ("Forms", "Controlled inputs, client validation, zod on auth pages"),
            ("API", "api/*.api.ts modules per domain"),
            ("Accessibility", "Labels, semantic main/section/article, aria-live toasts"),
        ],
    )
    add_page_break(doc)

    # 12 Backend
    add_heading(doc, "12. Backend Implementation", 1)
    add_para(
        doc,
        "NestJS modules follow controller → service → repository pattern with DTO validation "
        "(class-validator), Swagger at /api/docs, global JwtAuthGuard with @Public() bypass, "
        "RolesGuard on privileged endpoints, ThrottlerGuard for rate limiting, and ScheduleModule "
        "for complaint SLA cron checks."
    )
    add_page_break(doc)

    # 13 API
    add_heading(doc, "13. API Design and Testing", 1)
    api_rows = [
        ("POST", "/api/auth/login", "Login", "No"),
        ("POST", "/api/auth/register", "Register student", "No"),
        ("GET", "/api/complaints", "List complaints", "Yes"),
        ("POST", "/api/complaints", "Create complaint", "Yes"),
        ("POST", "/api/ai/classify", "Classify text", "Yes"),
        ("GET", "/api/bookings", "List bookings", "Yes"),
        ("POST", "/api/bookings", "Create booking", "Yes"),
        ("GET", "/api/past-papers", "List papers", "Yes"),
        ("POST", "/api/past-papers", "Upload paper", "Yes"),
        ("GET", "/api/events", "List events", "Yes"),
        ("POST", "/api/events/:id/register", "Register", "Yes"),
        ("POST", "/api/events/:id/pay", "Raast reference", "Yes"),
        ("GET", "/api/moderation/queue", "Moderation queue", "Admin"),
        ("POST", "/api/announcements", "Create announcement", "Admin"),
    ]
    add_table(doc, ["Method", "Endpoint", "Purpose", "Auth"], api_rows)
    add_para(
        doc,
        "API testing should be demonstrated with Postman collections showing valid login, invalid "
        "credentials, missing fields, unauthorized access, and successful CRUD samples. "
        "Swagger UI at http://localhost:3000/api/docs supports interactive testing."
    )
    add_figure_placeholder(doc, "14", "Postman Login Success", "Screenshot of 200 OK login response")
    add_page_break(doc)

    # 14 Security
    add_heading(doc, "14. Security Implementation", 1)
    add_bullets(
        doc,
        [
            "Passwords hashed with bcrypt (cost factor 10) before storage.",
            "JWT access tokens; refresh token rotation stored in database.",
            "Role-based access: STUDENT, FACULTY, DEPARTMENT_OFFICER, ADMIN.",
            "Public register forces STUDENT role unless requester is ADMIN.",
            "DTO whitelist and forbidNonWhitelisted on ValidationPipe.",
            "Helmet and CORS configured in main.ts.",
            "Frontend ProtectedRoute and RoleRoute prevent unauthorized UI access.",
        ],
    )
    add_page_break(doc)

    # 15 AI
    add_heading(doc, "15. AI / Intelligent Feature", 1)
    add_heading(doc, "15.1 AI Problem", 2)
    add_para(doc, "(1) Route complaints to the correct department. (2) Flag spam or abusive user content.")
    add_heading(doc, "15.2 Input", 2)
    add_para(doc, "Complaint title and description; moderation uses aggregated title + body text.")
    add_heading(doc, "15.3 Algorithm/Model", 2)
    add_para(
        doc,
        "TF-IDF vectorization with Multinomial Naive Bayes classifier; exported to model.json "
        "from Python training script in ai/ folder."
    )
    add_heading(doc, "15.4–15.6 Processing, Output, Integration", 2)
    add_para(
        doc,
        "NestJS AiService tokenizes input, computes class probabilities, returns department label "
        "and confidence; complaints store predicted_department and ai_confidence. reviewContent() "
        "applies heuristic spam keywords for moderation pipeline."
    )
    add_figure_placeholder(doc, "15", "AI Classification Flow", "React → API → AiModule → result stored in DB")
    add_page_break(doc)

    # 16 Testing
    add_heading(doc, "16. Testing", 1)
    add_heading(doc, "16.1 Functional Testing", 2)
    test_rows = [
        ("TC-01", "Login valid", "admin@uniserve.edu / password123", "Admin dashboard", "Pass"),
        ("TC-02", "Login invalid", "Wrong password", "Error message", "Pass"),
        ("TC-03", "Book facility", "Valid slot", "Pending booking", "Pass"),
        ("TC-04", "Past paper upload", "Image < 4MB", "Pending moderation", "Pass"),
        ("TC-05", "Paid event", "Raast simulate", "Awaiting approval", "Pass"),
        ("TC-06", "Unauthorized API", "No token", "401", "Pass"),
    ]
    add_table(doc, ["Test ID", "Function", "Input", "Expected", "Status"], test_rows)
    add_heading(doc, "16.2–16.4 API, Validation, Security Testing", 2)
    add_para(
        doc,
        "Jest unit tests exist for auth and complaints services. GitHub Actions runs backend build "
        "and tests against PostgreSQL service container when package.json is present."
    )
    add_page_break(doc)

    # 17 Performance
    add_heading(doc, "17. Performance and Evaluation", 1)
    add_para(
        doc,
        "Production builds complete successfully (NestJS compile, Vite bundle). Pagination limits "
        "list payload size. Database indexes support complaint and booking queries. AI inference "
        "runs in-process without external API latency."
    )
    add_page_break(doc)

    # 18 Deployment
    add_heading(doc, "18. Deployment and CI/CD", 1)
    add_para(
        doc,
        "Repository: GitHub (branch final consolidates implementation). .github/workflows/ci.yml "
        "runs on push/PR: backend lint/build/test with Postgres service; frontend install and build "
        "when frontend/package.json exists. Environment variables documented in .env.example files."
    )
    add_figure_placeholder(doc, "16", "GitHub Actions CI Pipeline", "Workflow diagram or screenshot")
    add_page_break(doc)

    # 19 Agile
    add_heading(doc, "19. Agile Development and Project Management", 1)
    add_table(
        doc,
        ["Sprint", "Dates", "Focus", "Team"],
        [
            ("Sprint 1", "25–29 Nov", "Proposal, ERD, wireframes, repo", "All"),
            ("Sprint 2", "30 Nov–4 Dec", "Auth, DB, complaints, bookings API", "Farooq, Urwa"),
            ("Sprint 3", "5–8 Dec", "Dashboards, AI, notifications", "Farooq, Urwa"),
            ("Sprint 4", "9–10 Dec", "Testing, moderation, events, report", "All + Mohib"),
        ],
    )
    add_heading(doc, "Team responsibilities (3 members)", 2)
    add_table(
        doc,
        ["Member", "Reg ID", "Responsibilities"],
        [
            ("Muhammad Farooq", "242751", "Backend APIs, AI module, integration, architecture"),
            ("Mohib Ur Rehman", "242724", "Frontend features, UI testing, documentation, demo support"),
            ("Urwa Imran", "242703", "Database design, migrations, React dashboards, QA/Postman"),
        ],
    )
    add_page_break(doc)

    # 20–23
    add_heading(doc, "20. Results and Discussion", 1)
    add_para(
        doc,
        "The delivered UniServe platform integrates multiple campus modules in one codebase with "
        "working authentication, moderation, and admin approval paths. Paid events demonstrate "
        "realistic payment workflow using Raast references suitable for academic demonstration."
    )
    add_heading(doc, "21. Limitations", 1)
    add_bullets(
        doc,
        [
            "Raast payment is simulated; no live bank API integration.",
            "Email notifications require production SMTP configuration.",
            "AI model accuracy depends on training dataset size.",
            "Large base64 past-paper uploads limited to ~4MB on client.",
        ],
    )
    add_heading(doc, "22. Future Enhancements", 1)
    add_bullets(
        doc,
        [
            "Mobile application (React Native).",
            "Live Raast/payment gateway integration.",
            "Real-time chat between students and officers.",
            "Advanced analytics and PDF export for admin.",
            "Microservices split for very large deployments.",
        ],
    )
    add_heading(doc, "23. Conclusion", 1)
    add_para(
        doc,
        "UniServe addresses fragmented campus services through a secure, modular full-stack "
        "application aligned with CS-301L requirements. The team delivered core workflows, AI-assisted "
        "triage, PostgreSQL persistence, React dashboards, and CI automation suitable for "
        "viva demonstration and future extension."
    )
    add_page_break(doc)

    # 24 References
    add_heading(doc, "24. References", 1)
    refs = [
        "NestJS Documentation, https://docs.nestjs.com/",
        "React Documentation, https://react.dev/",
        "PostgreSQL Documentation, https://www.postgresql.org/docs/",
        "TypeORM Documentation, https://typeorm.io/",
        "OWASP Authentication Cheat Sheet",
        "Scikit-learn: Multinomial Naive Bayes",
        "Air University CS-301L Lab Project Guidelines",
    ]
    for i, r in enumerate(refs, 1):
        add_para(doc, f"[{i}] {r}")

    add_page_break(doc)
    # 25 Appendices
    add_heading(doc, "25. Appendices", 1)
    add_heading(doc, "Appendix A: Demo credentials", 2)
    add_table(
        doc,
        ["Role", "Email", "Password"],
        [
            ("Admin", "admin@uniserve.edu", "password123"),
            ("Officer", "ali.khan@uniserve.edu", "password123"),
            ("Student", "muhammad.farooq@uniserve.edu", "password123"),
        ],
    )
    add_heading(doc, "Appendix B: Run instructions", 2)
    add_bullets(
        doc,
        [
            "PostgreSQL: database uniserve_db, user postgres (configure in backend/.env).",
            "cd backend && npm run migration:run && npm run seed && npm run start:dev",
            "cd frontend && npm run dev",
            "API docs: http://localhost:3000/api/docs",
        ],
    )
    add_heading(doc, "Appendix C: Screenshot checklist for final submission", 2)
    add_bullets(
        doc,
        [
            "Replace all [insert screenshot here] placeholders in Section 10 with captured PNGs.",
            "Export ERD from docs/database/erd.mmd using Mermaid CLI.",
            "Include Postman collection export in appendix folder.",
        ],
    )

    return doc


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    doc = build_report()
    doc.save(OUT_FILE)
    print(f"Wrote: {OUT_FILE}")
    print(f"Size: {os.path.getsize(OUT_FILE)} bytes")


if __name__ == "__main__":
    main()