import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Register from './pages/Register'
import StudentDashboard from './pages/StudentDashboard'
import NewComplaint from './pages/NewComplaint'
import ComplaintDetail from './pages/ComplaintDetail'
import Bookings from './pages/Bookings'
import Maintenance from './pages/Maintenance'
import Notifications from './pages/Notifications'
import Profile from './pages/Profile'
import OfficerDashboard from './pages/OfficerDashboard'
import AdminDashboard from './pages/AdminDashboard'
import NotFound from './pages/NotFound'
import { useAuth } from './context/AuthContext'
import { homePathForRole, ROLES } from './utils/roles'

const USER_ROLES = [ROLES.STUDENT, ROLES.STAFF]
const ALL_ROLES = [ROLES.STUDENT, ROLES.STAFF, ROLES.OFFICER, ROLES.ADMIN]

const guard = (roles, page) => <ProtectedRoute allowedRoles={roles}>{page}</ProtectedRoute>

export default function App() {
  const { user } = useAuth()
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Navigate to={user ? homePathForRole(user.role) : '/login'} replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={guard(USER_ROLES, <StudentDashboard />)} />
        <Route path="/complaints/new" element={guard(USER_ROLES, <NewComplaint />)} />
        <Route path="/bookings" element={guard(USER_ROLES, <Bookings />)} />
        <Route path="/maintenance" element={guard(USER_ROLES, <Maintenance />)} />
        <Route path="/complaints/:id" element={guard(ALL_ROLES, <ComplaintDetail />)} />
        <Route path="/notifications" element={guard(ALL_ROLES, <Notifications />)} />
        <Route path="/profile" element={guard(ALL_ROLES, <Profile />)} />
        <Route path="/officer" element={guard([ROLES.OFFICER], <OfficerDashboard />)} />
        <Route path="/admin" element={guard([ROLES.ADMIN], <AdminDashboard />)} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  )
}
