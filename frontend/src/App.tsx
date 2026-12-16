import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ToastContainer } from './components/ToastContainer'
import { ProtectedRoute } from './components/ProtectedRoute'
import { RoleRoute } from './components/RoleRoute'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { DashboardLayout } from './layouts/DashboardLayout'
import { AdminLayout } from './layouts/AdminLayout'
import { AdminDashboard } from './pages/admin/AdminDashboard'
import { ContentReviewPage } from './pages/admin/ContentReviewPage'
import { SpamPage } from './pages/admin/SpamPage'
import { EventPaymentsPage } from './pages/admin/EventPaymentsPage'
import { AdminBookingsPage } from './pages/admin/AdminBookingsPage'
import { AdminFacilitiesPage } from './pages/admin/AdminFacilitiesPage'
import { AdminTransportPage } from './pages/admin/AdminTransportPage'
import { OverviewPage } from './pages/dashboard/OverviewPage'
import { ComplaintsPage } from './pages/dashboard/ComplaintsPage'
import { BookingsPage } from './pages/dashboard/BookingsPage'
import { PastPapersPage } from './pages/dashboard/PastPapersPage'
import { TeacherReviewsPage } from './pages/dashboard/TeacherReviewsPage'
import { EventsPage } from './pages/dashboard/EventsPage'
import { MaintenancePage } from './pages/dashboard/MaintenancePage'
import { AnnouncementsPage } from './pages/dashboard/AnnouncementsPage'
import { NotificationsPage } from './pages/dashboard/NotificationsPage'
import { LostFoundPage } from './pages/dashboard/LostFoundPage'
import { TransportHubPage } from './pages/dashboard/TransportHubPage'
import { ProfilePage } from './pages/dashboard/ProfilePage'
import { DutiesPage } from './pages/dashboard/DutiesPage'
import { ForgotPasswordPage, ResetPasswordPage } from './pages/PasswordResetPages'
import { AdminUsersPage } from './pages/admin/AdminUsersPage'
import { AdminDepartmentsPage } from './pages/admin/AdminDepartmentsPage'
import { UserRole } from './utils/constants'

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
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
                  <Outlet />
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
                    <Outlet />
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App
