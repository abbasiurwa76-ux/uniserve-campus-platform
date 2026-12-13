# Frontend (React + Vite)

Role-based dashboards for UniServe. Owner: Urwa Imran.

## Run locally
    cd frontend
    npm install
    cp .env.example .env
    npm run dev

Opens at http://localhost:5173.

## Structure
- `src/pages/`: one file per screen (Login, Register, dashboards, complaint pages)
- `src/components/`: shared UI (Navbar, ProtectedRoute)
- `src/context/`: AuthContext and ComplaintsContext (mock data for now, JWT and real API in Sprint 3)
- `src/services/`: mock data and API helper for the NestJS backend
- `src/utils/`: roles and helpers
