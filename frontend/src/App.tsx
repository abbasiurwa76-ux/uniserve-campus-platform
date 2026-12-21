import { lazy, Suspense, type ComponentType } from 'react'
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ToastContainer } from './components/ToastContainer'
import { ProtectedRoute } from './components/ProtectedRoute'
import { RoleRoute } from './components/RoleRoute'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { DashboardLayout } from './layouts/DashboardLayout'
import { AdminLayout } from './layouts/AdminLayout'
import { LoadingPage, LoadingSpinner } from './components/ui/LoadingSpinner'
import { UserRole } from './utils/constants'

// Every page except the entry pages is loaded on first visit, so the first
// download stays small and each section arrives as its own chunk.
function page<M, K extends keyof M>(load: () => Promise<M>, name: K) {
  return lazy(() => load().then((m) => ({ default: m[name] as ComponentType })))
}

const AdminDashboard = page(() => import('./pages/admin/AdminDashboard'), 'AdminDashboard')
const ContentReviewPage = page(() => import('./pages/admin/ContentReviewPage'), 'ContentReviewPage')
const SpamPage = page(() => import('./pages/admin/SpamPage'), 'SpamPage')
const EventPaymentsPage = page(() => import('./pages/admin/EventPaymentsPage'), 'EventPaymentsPage')
const AdminBookingsPage = page(() => import('./pages/admin/AdminBookingsPage'), 'AdminBookingsPage')
const AdminFacilitiesPage = page(() => import('./pages/admin/AdminFacilitiesPage'), 'AdminFacilitiesPage')
const AdminTransportPage = page(() => import('./pages/admin/AdminTransportPage'), 'AdminTransportPage')
const OverviewPage = page(() => import('./pages/dashboard/OverviewPage'), 'OverviewPage')
const ComplaintsPage = page(() => import('./pages/dashboard/ComplaintsPage'), 'ComplaintsPage')
const BookingsPage = page(() => import('./pages/dashboard/BookingsPage'), 'BookingsPage')
const PastPapersPage = page(() => import('./pages/dashboard/PastPapersPage'), 'PastPapersPage')
const TeacherReviewsPage = page(() => import('./pages/dashboard/TeacherReviewsPage'), 'TeacherReviewsPage')
const EventsPage = page(() => import('./pages/dashboard/EventsPage'), 'EventsPage')
const MaintenancePage = page(() => import('./pages/dashboard/MaintenancePage'), 'MaintenancePage')
const AnnouncementsPage = page(() => import('./pages/dashboard/AnnouncementsPage'), 'AnnouncementsPage')
const NotificationsPage = page(() => import('./pages/dashboard/NotificationsPage'), 'NotificationsPage')
const LostFoundPage = page(() => import('./pages/dashboard/LostFoundPage'), 'LostFoundPage')
const TransportHubPage = page(() => import('./pages/dashboard/TransportHubPage'), 'TransportHubPage')
const ProfilePage = page(() => import('./pages/dashboard/ProfilePage'), 'ProfilePage')
const DutiesPage = page(() => import('./pages/dashboard/DutiesPage'), 'DutiesPage')
const ForgotPasswordPage = page(() => import('./pages/PasswordResetPages'), 'ForgotPasswordPage')
const ResetPasswordPage = page(() => import('./pages/PasswordResetPages'), 'ResetPasswordPage')
const AdminUsersPage = page(() => import('./pages/admin/AdminUsersPage'), 'AdminUsersPage')
const AdminDepartmentsPage = page(() => import('./pages/admin/AdminDepartmentsPage'), 'AdminDepartmentsPage')
const NotFoundPage = page(() => import('./pages/NotFoundPage'), 'NotFoundPage')

/** Keeps the sidebar on screen while a dashboard page loads. */
function PageOutlet() {
  return (
    <Suspense
      fallback={
        <div className="py-24">
          <LoadingSpinner size="lg" />
        </div>
      }
    >
      <Outlet />
    </Suspense>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={<LoadingPage />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Student/Staff Dashboard */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute membersOnly>
                  <DashboardLayout>
                    <PageOutlet />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            >
              <Route index element={<OverviewPage />} />
              <Route path="complaints" element={<ComplaintsPage />} />
              <Route path="bookings" element={<BookingsPage />} />
              <Route path="past-papers" element={<PastPapersPage />} />
              <Route path="teacher-reviews" element={<TeacherReviewsPage />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="maintenance" element={<MaintenancePage />} />
              <Route path="announcements" element={<AnnouncementsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="transport" element={<TransportHubPage />} />
              <Route path="lost-found" element={<LostFoundPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="duties" element={<DutiesPage />} />
            </Route>

            {/* Admin */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <RoleRoute allowedRoles={[UserRole.ADMIN]}>
                    <AdminLayout>
                      <PageOutlet />
                    </AdminLayout>
                  </RoleRoute>
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="departments" element={<AdminDepartmentsPage />} />
              <Route path="review" element={<ContentReviewPage />} />
              <Route path="spam" element={<SpamPage />} />
              <Route path="event-payments" element={<EventPaymentsPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="facilities" element={<AdminFacilitiesPage />} />
              <Route path="transport" element={<AdminTransportPage />} />
              <Route path="complaints" element={<ComplaintsPage />} />
              <Route path="maintenance" element={<MaintenancePage />} />
              <Route path="announcements" element={<AnnouncementsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="duties" element={<DutiesPage />} />
            </Route>

            {/* Catch all */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        <ToastContainer />
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App
