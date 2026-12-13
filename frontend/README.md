# UniServe Frontend

Modern React frontend for the UniServe Smart University Campus Services Platform.

## Tech Stack

- **React 19** with TypeScript
- **Vite** - Fast build tool
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** (Radix UI) - Accessible component primitives
- **Framer Motion** - Animation library
- **Redux Toolkit** - State management
- **TanStack Query** - Server state management
- **React Hook Form + Zod** - Form handling and validation
- **axios** - HTTP client with interceptors
- **Socket.IO** - Real-time communication
- **Recharts** - Data visualization
- **FullCalendar** - Booking calendar
- **Lucide React** - Icon library

## Project Structure

```
src/
├── api/              # API client and service layer
├── components/       # Reusable UI components
│   └── ui/          # Base UI components (Button, Input, etc.)
├── features/        # Feature-based modules
│   ├── auth/        # Authentication
│   ├── complaints/  # Complaint management
│   ├── bookings/    # Facility bookings
│   └── admin/       # Admin features
├── hooks/           # Custom React hooks
├── lib/             # Third-party library configurations
├── store/           # Redux store and slices
├── types/           # TypeScript type definitions
├── utils/           # Utility functions and constants
└── test/            # Test files

```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Backend server running at `http://localhost:3000`

### Installation

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

### Environment Variables

```env
VITE_API_URL=http://localhost:3000
VITE_WS_URL=http://localhost:3000
VITE_DEMO_MODE=true
VITE_APP_NAME=UniServe
VITE_APP_TAGLINE=Smart University Campus Services
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run linter
- `npm test` - Run unit tests
- `npm run test:ui` - Run tests with UI
- `npm run test:e2e` - Run end-to-end tests
- `npm run test:coverage` - Generate test coverage report

## Features

### Public Landing Page
- Hero section with animated stats
- Features showcase
- Live AI classification demo
- FAQ accordion
- Responsive design with dark mode

### Authentication
- Login/Register with validation
- Password strength meter
- Demo mode with quick-fill credentials
- JWT token management with auto-refresh
- Role-based access control

### Student Dashboard
- Submit new complaints with AI-powered routing
- Track complaint status with timeline
- Book facilities with conflict detection
- View announcements and notifications

### Officer Dashboard
- Kanban board for complaint management
- Approve/reject booking requests
- Internal notes and status updates
- SLA countdown indicators

### Admin Dashboard
- System overview with KPIs
- User and department management
- AI triage queue with manual override
- Performance analytics and reports
- Audit logs

## Design System

See [docs/design-system.md](../docs/design-system.md) for complete design tokens, color palette, typography scale, and component specifications.

### Key Design Features

- **Glassmorphism effects** on navigation and modals
- **Smooth animations** with Framer Motion (respects prefers-reduced-motion)
- **Dark/light mode** with system preference detection
- **Accessible by default** - WCAG 2.1 AA compliance
- **Responsive** - Mobile-first design

## Testing

### Unit Tests

```bash
npm test
```

Tests are colocated with components using Vitest and React Testing Library.

### E2E Tests

```bash
npm run test:e2e
```

End-to-end tests use Playwright covering critical user flows.

## Building for Production

```bash
npm run build
```

Build artifacts will be in the `dist/` directory.

## Demo Credentials

When `VITE_DEMO_MODE=true`, the following test accounts are available:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@uniserve.edu | Admin123! |
| Officer | officer.it@uniserve.edu | Officer123! |
| Student | student1@uniserve.edu | Student123! |

## Browser Support

- Chrome/Edge (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)

## Contributing

See [CONTRIBUTING.md](../CONTRIBUTING.md) for development guidelines.

## License

This project is part of an academic assignment for Air University Islamabad.
