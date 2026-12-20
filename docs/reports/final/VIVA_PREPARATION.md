# UniServe: Viva Preparation

Short answers to the questions examiners are most likely to ask, plus a demo script. Full details are in [FINAL_REPORT.md](FINAL_REPORT.md).

### Numbers to remember

| What | Number |
|---|---|
| API modules / endpoints | 20 / 127 |
| Database tables / migrations | 23 / 9 |
| Roles | 4: Student, Faculty, Department officer, Admin |
| AI dataset / test accuracy | 550 complaints, 5 departments / 90.9% on 110 held-out |
| Routing confidence threshold | 0.65 |
| Duplicate similarity threshold | 0.75 (cosine on TF-IDF) |
| Spam hold threshold | score ≥ 0.45 |
| Booking rules | ≤ 4 hours, ≤ 120 days ahead, auto-approved if clean |
| Tokens | access 1 hour, refresh 7 days (rotated, stored hashed) |
| Rate limits | 120 requests/min; auth 10/min |
| Tests | backend 47 unit + 24 e2e, frontend 17 |

### Five-minute demo script

1. Landing page (30 s): the problem, the AI feed preview, the before/after section.
2. Log in as the student (90 s): submit a clean complaint → show it routed with a confidence score. Submit "asdfghjkl qwrtzxcv" → show it rejected/held. Book a free slot → approved instantly.
3. Paid event (45 s): register, enter a Raast reference, show "awaiting approval".
4. Log in as the admin (90 s): dashboard counts → Held by AI (release one, reject one) → approve the payment → assign a duty to Sara with a due date.
5. Log in as Sara (30 s): the duty on her overview → Start → Mark done with a note.
6. Close (15 s): Swagger at /api/docs and /api/health showing the database connected.

### Questions and answers

#### Project and design

**Q1. What problem does UniServe solve?**

Campus services are spread over paper, e-mail and WhatsApp, so nothing is tracked. UniServe puts them in one system where every request has a status, an owner, a history and notifications, and the AI handles the first pass so staff only deal with exceptions.

**Q2. Why a three-tier architecture?**

Each tier can change on its own: the React app only knows the REST contract, the API owns all business rules and security, and only the API touches the database. It also means another client, such as a mobile app, could use the same API.

**Q3. Why NestJS instead of plain Express?**

NestJS runs on Express but adds structure: modules, dependency injection, guards, pipes and decorators. Security and validation become declarative and global (@Roles, ValidationPipe), and the code stays consistent across 20 modules.

**Q4. Why PostgreSQL rather than MongoDB?**

The data is highly relational (users, departments, complaints, bookings, registrations) and needs integrity: foreign keys, unique constraints, transactions for booking conflicts and payments, and enums for statuses. A relational database gives these for free.

**Q5. Why both Redux and TanStack Query?**

They solve different problems. Redux holds client state that many components share: the signed-in user, tokens, theme and toasts. TanStack Query manages server data: caching, refetching, loading and error states, and invalidation after a mutation. Putting server data in Redux would mean writing all of that by hand.

#### Security

**Q6. How does authentication work?**

Login checks the bcrypt hash and returns a short-lived JWT access token (1 hour) and a refresh token (7 days). The access token goes in the Authorization header. The refresh token is stored in the database only as a SHA-256 hash; each refresh revokes it and issues a new pair (rotation), so a stolen refresh token can be used only once and logout or a password change revokes all sessions.

**Q7. JWT is stateless, so how do you log someone out?**

The access token simply expires within an hour. Logout revokes the refresh token in the database, so no new access token can be issued. A password change revokes every refresh token for that user.

**Q8. How is authorisation enforced?**

On the server, in layers. A global JwtAuthGuard requires a valid token everywhere except @Public() routes. RolesGuard reads @Roles() and @MembersOnly() metadata. Services then check ownership, so a student asking for someone else's complaint gets 404 (not 403, which would reveal that it exists). The React route guards only improve usability.

**Q9. What stops a user from making themselves an admin at sign-up?**

The register DTO has no role field and ValidationPipe uses whitelist + forbidNonWhitelisted, so sending role returns 400. The service also always creates a STUDENT. We tested this in the access-control probe.

**Q10. How do you prevent SQL injection?**

All queries go through TypeORM's repositories or query builder with bound parameters; user input is never concatenated into SQL. We tested search with injection strings and got a normal empty result.

**Q11. And XSS?**

React escapes everything it renders, we never use dangerouslySetInnerHTML for user content, Helmet sets security headers, and links in events must be http(s) so a javascript: URL cannot be stored.

**Q12. What did the final security audit change?**

We removed hard-coded database password fallbacks, made docker-compose require the password from .env, replaced a real-looking password in .env.example, disabled the Raast simulator in production, patched vulnerable dev dependencies to reach 0 npm audit findings, and added a health endpoint.

**Q13. Why does login take the same time for an unknown e-mail?**

If we returned immediately for unknown e-mails, an attacker could time responses to find valid accounts. We compare against a dummy bcrypt hash, so both cases do the same work, and the error message is generic.

#### AI

**Q14. Explain how complaint routing works.**

The text is cleaned and turned into a TF-IDF vector. A Multinomial Naive Bayes model gives a probability for each of the 5 departments. If the best one is at least 65% likely, the complaint is routed there automatically; otherwise an admin routes it by hand. The prediction and confidence are saved on the complaint.

**Q15. What is TF-IDF?**

Term frequency times inverse document frequency. A word scores high if it appears often in this complaint but rarely across all complaints, so words like "wifi" or "bus" carry weight and common words like "the" do not.

**Q16. Why Naive Bayes and not a neural network?**

With 550 examples a neural network would overfit. Naive Bayes trains in seconds, is a strong baseline for text, gives calibrated-enough probabilities for a confidence threshold, and is simple enough to run in TypeScript from a JSON file, so production needs no Python or GPU.

**Q17. How do you know the TypeScript version matches the Python model?**

train.py exports parity_test_cases.json: sample texts with the probabilities scikit-learn produced. The TypeScript implementation is checked against them in a unit test.

**Q18. What is the accuracy, and where is it weak?**

90.9% on 110 held-out complaints. Security is the weakest class at 72.7% because security complaints share words with maintenance and administration. The 65% threshold sends uncertain cases to a person instead of guessing.

**Q19. How does spam moderation work, and why rules instead of ML?**

autoModerate adds weighted signals (spam phrases, links, capitals, abuse in English and Roman Urdu, WhatsApp lures, gibberish, repeated words) and holds anything scoring 0.45 or more. We had no labelled spam dataset; rules are transparent, so the admin sees exactly why something was held, and safe, because a false positive only means a person takes a look.

**Q20. What happens if the AI makes a mistake?**

Both directions are covered. A wrongly held item appears in Held by AI, where the admin clicks "Not spam, publish". A wrongly approved item appears in AI approvals for 7 days, where the admin can take it down. A low-confidence routing goes to manual routing.

**Q21. How are duplicate complaints detected?**

The new complaint's TF-IDF vector is compared with open complaints in the same department using cosine similarity. Above 0.75 it is recorded in the history as a possible duplicate, so the officer can merge the work.

#### Database

**Q22. Is your schema normalised?**

Yes, to third normal form. Repeating data lives in child tables (comments, status history, attachments, registrations) and every non-key column depends only on its table's key; for example, users reference departments by ID instead of storing the department name.

**Q23. Why UUIDs instead of auto-increment IDs?**

They cannot be guessed or enumerated (/complaints/1, /2, ...), they are unique across tables, and they can be generated without a round trip to the database.

**Q24. Why migrations instead of synchronize: true?**

synchronize can silently drop or alter columns and data. Migrations are versioned, reviewed, repeatable on every machine and in CI, and can be rolled back.

**Q25. How do you stop double bookings?**

The service checks for overlapping approved or pending bookings for the same facility inside a transaction, locking the rows it reads (SELECT ... FOR UPDATE), before saving, and the UI greys out booked slots. The check is on the server, so two people clicking at the same moment cannot both succeed.

**Q26. How did you confirm the database is fully connected?**

GET /api/health runs SELECT 1, measures latency and checks for pending migrations. We also listed all 9 migrations as applied and ran TypeORM's schema diff to make sure the entity classes match the live tables.

#### Frontend

**Q27. How do protected routes work?**

ProtectedRoute checks the Redux auth state and redirects to /login. Role-gated routes redirect admins to /admin and members to /dashboard. The server enforces the same rules, so changing the frontend cannot unlock anything.

**Q28. What happens when the access token expires mid-session?**

The axios response interceptor catches the 401, calls /auth/refresh once (queuing other failed requests), saves the new tokens and retries. If refresh fails, the user is logged out.

**Q29. How is validation shared between frontend and backend?**

The same rules (names, registration IDs, strong passwords, phone numbers) exist in frontend/src/utils/validators.ts and backend common/validation. The frontend gives instant feedback; the backend DTOs are the real gate.

#### Testing and DevOps

**Q30. What do your tests cover?**

Unit tests cover the AI service (preprocessing, parity with Python, similarity, moderation), auth (hashing, tokens, reset), bookings (conflicts, auto-approval) and complaints (transitions, routing). The 24 end-to-end tests call the real API over HTTP against a test database: auth flows, role checks, validation errors and main CRUD paths. Frontend tests cover the shared validators.

**Q31. What does your CI pipeline do?**

On every push GitHub Actions starts PostgreSQL, installs dependencies, runs migrations, lint, unit tests with coverage, end-to-end tests and the build for the backend, then lint, tests and build for the frontend. A failing step fails the run.

#### Process and reflection

**Q32. How did you work as a team?**

Four one-week sprints with a shared GitHub repository and feature branches merged through pull requests. Backend and AI, database and dashboards, and frontend and testing were split among the three members (Appendix A).

**Q33. What was the hardest part?**

Making AI moderation trustworthy. Auto-publishing is only safe if mistakes are visible and reversible, so we stored a readable note on every decision and built both the Held by AI queue and the AI approvals list with take-down.

**Q34. What would you do with more time?**

Retrain the router on real data using admin corrections, add e-mail and push notifications, a live payment gateway, object storage for files, and deploy with HTTPS, backups and monitoring.
