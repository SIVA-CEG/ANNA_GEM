import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { NotifProvider } from './context/NotifContext'

// Layouts
import AdminLayout from './components/common/AdminLayout'
import SchoolLayout from './components/common/SchoolLayout'

// Auth pages
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import LandingPage from './pages/LandingPage'

// Admin pages
import AdminDashboard from './pages/admin/Dashboard'
import AdminSlots from './pages/admin/Slots'
import AdminBookings from './pages/admin/Bookings'
import AdminPayments from './pages/admin/Payments'
import AdminSchools from './pages/admin/Schools'
import AdminUsers from './pages/admin/Users'
import AdminSettings from './pages/admin/Settings'
import AdminReports from './pages/admin/Reports'
import AdminBookingDetail from './pages/admin/BookingDetail'

// School pages
import SchoolDashboard from './pages/school/Dashboard'
import SchoolSlots from './pages/school/Slots'
import SchoolBookings from './pages/school/Bookings'
import SchoolBookingDetail from './pages/school/BookingDetail'
import SchoolProfile from './pages/school/Profile'

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth()
  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/unauthorized" replace />
  return children
}

function FullPageLoader() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg-base)' }}>
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" style={{ width: 36, height: 36, borderWidth: 3, margin: '0 auto 12px' }} />
        <p style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>Loading...</p>
      </div>
    </div>
  )
}

function AppRoutes() {
  const { user, loading } = useAuth()
  if (loading) return <FullPageLoader />

  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={user ? <Navigate to={user.role === 'school_coordinator' ? '/school' : '/admin'} /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/school" /> : <RegisterPage />} />

      {/* Admin routes */}
      <Route path="/admin" element={
        <ProtectedRoute roles={['super_admin', 'admin']}>
          <AdminLayout />
        </ProtectedRoute>
      }>
        <Route index element={<AdminDashboard />} />
        <Route path="slots" element={<AdminSlots />} />
        <Route path="bookings" element={<AdminBookings />} />
        <Route path="bookings/:id" element={<AdminBookingDetail />} />
        <Route path="payments" element={<AdminPayments />} />
        <Route path="schools" element={<AdminSchools />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>

      {/* School routes */}
      <Route path="/school" element={
        <ProtectedRoute roles={['school_coordinator']}>
          <SchoolLayout />
        </ProtectedRoute>
      }>
        <Route index element={<SchoolDashboard />} />
        <Route path="slots" element={<SchoolSlots />} />
        <Route path="bookings" element={<SchoolBookings />} />
        <Route path="bookings/:id" element={<SchoolBookingDetail />} />
        <Route path="profile" element={<SchoolProfile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <NotifProviderWrapper />
    </AuthProvider>
  )
}

function NotifProviderWrapper() {
  return (
    <NotifProvider>
      <AppRoutes />
    </NotifProvider>
  )
}