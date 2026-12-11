import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PropertyScopeProvider } from './context/PropertyScopeContext'
import { ToastProvider } from './context/ToastContext'
import LoadingState from './components/LoadingState'

import HomePage from './pages/public/HomePage'
import Building1Page from './pages/public/Building1Page'
import Building2Page from './pages/public/Building2Page'
import GalleryPage from './pages/public/GalleryPage'
import ContactPage from './pages/public/ContactPage'

import LoginPage from './pages/auth/LoginPage'
import OwnerLayout from './layouts/OwnerLayout'
import ManagerLayout from './layouts/ManagerLayout'
import StudentLayout from './layouts/StudentLayout'

import RoomsPage from './pages/shared/RoomsPage'
import ComplaintsManagePage from './pages/shared/ComplaintsManagePage'

import OwnerOverviewPage from './pages/owner/OwnerOverviewPage'
import PropertiesPage from './pages/owner/PropertiesPage'
import ManagersPage from './pages/owner/ManagersPage'
import OwnerStudentsPage from './pages/owner/OwnerStudentsPage'
import RevenueAnalyticsPage from './pages/owner/RevenueAnalyticsPage'
import ExpensesPage from './pages/owner/ExpensesPage'
import ProfitLossPage from './pages/owner/ProfitLossPage'
import OccupancyAnalyticsPage from './pages/owner/OccupancyAnalyticsPage'
import OwnerPaymentsPage from './pages/owner/OwnerPaymentsPage'
import FinancialReportsPage from './pages/owner/FinancialReportsPage'
import PermissionsPage from './pages/owner/PermissionsPage'
import AuditLogsPage from './pages/owner/AuditLogsPage'

import ManagerOverviewPage from './pages/manager/ManagerOverviewPage'
import ManagerStudentsPage from './pages/manager/ManagerStudentsPage'
import TenanciesPage from './pages/manager/TenanciesPage'
import RentManagementPage from './pages/manager/RentManagementPage'
import OfflinePaymentsPage from './pages/manager/OfflinePaymentsPage'
import FoodManagementPage from './pages/manager/FoodManagementPage'
import NoticesPage from './pages/manager/NoticesPage'
import VisitorsPage from './pages/manager/VisitorsPage'
import LeavesPage from './pages/manager/LeavesPage'
import MaintenancePage from './pages/manager/MaintenancePage'
import ManagerReportsPage from './pages/manager/ManagerReportsPage'

import StudentDashboardPage from './pages/student/StudentDashboardPage'
import StudentRentPage from './pages/student/StudentRentPage'
import StudentPaymentsPage from './pages/student/StudentPaymentsPage'
import StudentPaymentHistoryPage from './pages/student/StudentPaymentHistoryPage'
import StudentComplaintsPage from './pages/student/StudentComplaintsPage'
import StudentComplaintStatusPage from './pages/student/StudentComplaintStatusPage'
import StudentFoodMenuPage from './pages/student/StudentFoodMenuPage'
import StudentNoticesPage from './pages/student/StudentNoticesPage'
import StudentLeavesPage from './pages/student/StudentLeavesPage'
import StudentProfilePage from './pages/student/StudentProfilePage'
import StudentDocumentsPage from './pages/student/StudentDocumentsPage'
import StudentEmergencyContactPage from './pages/student/StudentEmergencyContactPage'

function roleHome(role) {
  if (role === 'owner') return '/owner'
  if (role === 'manager') return '/manager'
  return '/student'
}

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen bg-brand-50 flex items-center justify-center p-6">
        <LoadingState message="Checking session..." />
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={roleHome(user.role)} replace />
  }
  return children
}

function LoginRoute() {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen bg-brand-50 flex items-center justify-center p-6">
        <LoadingState message="Loading MyStayPG..." />
      </div>
    )
  }
  if (user) return <Navigate to={roleHome(user.role)} replace />
  return <LoginPage />
}

function AnimatedRoutes() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public Marketing Website */}
        <Route path="/" element={<HomePage />} />
        <Route path="/building-1" element={<Building1Page />} />
        <Route path="/building-2" element={<Building2Page />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/contact" element={<ContactPage />} />

        {/* Portal Login */}
        <Route path="/login" element={<LoginRoute />} />

        {/* Owner Routes */}
        <Route
          path="/owner"
          element={
            <ProtectedRoute allowedRoles={['owner']}>
              <OwnerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<OwnerOverviewPage />} />
          <Route path="properties" element={<PropertiesPage />} />
          <Route path="managers" element={<ManagersPage />} />
          <Route path="rooms" element={<RoomsPage />} />
          <Route path="students" element={<OwnerStudentsPage />} />
          <Route path="revenue" element={<RevenueAnalyticsPage />} />
          <Route path="expenses" element={<ExpensesPage />} />
          <Route path="pnl" element={<ProfitLossPage />} />
          <Route path="occupancy" element={<OccupancyAnalyticsPage />} />
          <Route path="payments" element={<OwnerPaymentsPage />} />
          <Route path="complaints" element={<ComplaintsManagePage />} />
          <Route path="reports" element={<FinancialReportsPage />} />
          <Route path="permissions" element={<PermissionsPage />} />
          <Route path="audit-logs" element={<AuditLogsPage />} />
        </Route>

        {/* Manager Routes */}
        <Route
          path="/manager"
          element={
            <ProtectedRoute allowedRoles={['manager']}>
              <ManagerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<ManagerOverviewPage />} />
          <Route path="students" element={<ManagerStudentsPage />} />
          <Route path="rooms" element={<RoomsPage />} />
          <Route path="tenancies" element={<TenanciesPage />} />
          <Route path="rent" element={<RentManagementPage />} />
          <Route path="payments" element={<OfflinePaymentsPage />} />
          <Route path="complaints" element={<ComplaintsManagePage />} />
          <Route path="food-menu" element={<FoodManagementPage />} />
          <Route path="notices" element={<NoticesPage />} />
          <Route path="visitors" element={<VisitorsPage />} />
          <Route path="leaves" element={<LeavesPage />} />
          <Route path="maintenance" element={<MaintenancePage />} />
          <Route path="reports" element={<ManagerReportsPage />} />
        </Route>

        {/* Student Routes */}
        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentDashboardPage />} />
          <Route path="rent" element={<StudentRentPage />} />
          <Route path="payments" element={<StudentPaymentsPage />} />
          <Route path="payment-history" element={<StudentPaymentHistoryPage />} />
          <Route path="complaints" element={<StudentComplaintsPage />} />
          <Route path="complaint-status" element={<StudentComplaintStatusPage />} />
          <Route path="food-menu" element={<StudentFoodMenuPage />} />
          <Route path="notices" element={<StudentNoticesPage />} />
          <Route path="leaves" element={<StudentLeavesPage />} />
          <Route path="profile" element={<StudentProfilePage />} />
          <Route path="documents" element={<StudentDocumentsPage />} />
          <Route path="emergency-contact" element={<StudentEmergencyContactPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <PropertyScopeProvider>
            <AnimatedRoutes />
          </PropertyScopeProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
