import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { NotificationProvider } from './context/NotificationContext'
import { SocketProvider } from './context/SocketContext'
import { ThemeProvider } from './context/ThemeContext'
import Layout from './components/Layout'
import Notification from './components/Notification'
import { ProtectedRoute, RoleProtectedRoute, PublicRoute } from './components/ProtectedRoute'
import LoadingSpinner from './components/LoadingSpinner'
import { ROUTES, ROLES } from './config/routes'

// Pages
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import IncidentReporting from './pages/IncidentReporting'
import AmbulanceDashboard from './pages/AmbulanceDashboard'
import HospitalManagement from './pages/HospitalManagement'
import Reports from './pages/Reports'
import {
  CitizenDashboard,
  AuthorityDashboard,
  ParamedicDashboard,
  HospitalDashboard
} from './pages/RoleDashboards'
import Settings from './pages/Settings'
import ContactUs from './pages/ContactUs'

import './App.css'

/**
 * 404 Not Found Page
 */
function NotFound() {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      textAlign: 'center'
    }}>
      <h1>404 - Page Not Found</h1>
      <p>The page you're looking for doesn't exist or you don't have access to it.</p>
      <a href="/" style={{ marginTop: '20px', color: '#0066cc' }}>
        Go back to dashboard
      </a>
    </div>
  )
}

function App() {
  return (
    <ThemeProvider>
    <Router>
      <AuthProvider>
        <NotificationProvider>
          <Routes>
            {/* ==================== PUBLIC ROUTES ==================== */}
            {/* Login - accessible to unauthenticated users only */}
            <Route
              path={ROUTES.LOGIN}
              element={
                <PublicRoute>
                  <Login />
                </PublicRoute>
              }
            />

            {/* Register - accessible to unauthenticated users only */}
            <Route
              path={ROUTES.REGISTER}
              element={
                <PublicRoute>
                  <Register />
                </PublicRoute>
              }
            />

            {/* ==================== PROTECTED ROUTES ==================== */}
            {/* All protected routes use Layout wrapper */}
            <Route
              element={
                <ProtectedRoute>
                  <SocketProvider>
                    <Layout />
                  </SocketProvider>
                </ProtectedRoute>
              }
            >
              {/* Default Dashboard - accessible to all authenticated users */}
              <Route path={ROUTES.HOME} element={<Dashboard />} />

              {/* ---- Role-Specific Dashboards ---- */}
              <Route
                path={ROUTES.CITIZEN_DASHBOARD}
                element={
                  <RoleProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
                    <CitizenDashboard />
                  </RoleProtectedRoute>
                }
              />

              <Route
                path={ROUTES.AUTHORITY_DASHBOARD}
                element={
                  <RoleProtectedRoute allowedRoles={[ROLES.AUTHORITY]}>
                    <AuthorityDashboard />
                  </RoleProtectedRoute>
                }
              />

              <Route
                path={ROUTES.PARAMEDIC_DASHBOARD}
                element={
                  <RoleProtectedRoute allowedRoles={[ROLES.PARAMEDIC]}>
                    <ParamedicDashboard />
                  </RoleProtectedRoute>
                }
              />

              <Route
                path={ROUTES.HOSPITAL_DASHBOARD}
                element={
                  <RoleProtectedRoute allowedRoles={[ROLES.HOSPITAL]}>
                    <HospitalDashboard />
                  </RoleProtectedRoute>
                }
              />

              {/* ---- Feature Routes - Role-Based Access ---- */}
              {/* Incidents - All authenticated users */}
              <Route
                path={ROUTES.INCIDENTS}
                element={<IncidentReporting />}
              />

              {/* Ambulances - All authenticated users for demo */}
              <Route
                path={ROUTES.AMBULANCES}
                element={<AmbulanceDashboard />}
              />

              {/* Hospitals - All authenticated users for demo */}
              <Route
                path={ROUTES.HOSPITALS}
                element={<HospitalManagement />}
              />

              {/* Reports - All authenticated users for demo */}
              <Route
                path={ROUTES.REPORTS}
                element={<Reports />}
              />

              {/* Settings */}
              <Route
                path={ROUTES.SETTINGS}
                element={<Settings />}
              />

              {/* Contact Us / Emergency Contacts */}
              <Route
                path={ROUTES.CONTACT_US}
                element={<ContactUs />}
              />
            </Route>

            {/* ==================== ERROR ROUTES ==================== */}
            {/* Catch-all for undefined routes */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Notification />
        </NotificationProvider>
      </AuthProvider>
    </Router>
    </ThemeProvider>
  )
}

export default App
