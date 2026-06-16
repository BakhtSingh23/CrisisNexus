import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { canAccessRoute } from '../config/routes'
import LoadingSpinner from './LoadingSpinner'

/**
 * Protected route component - requires authentication
 * Redirects unauthenticated users to login with return URL
 */
export function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <LoadingSpinner text="Loading..." />
  }

  if (!isAuthenticated) {
    // Redirect to login, but save the original location so we can return after login
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}

/**
 * Role-based protected route - requires specific role(s)
 * Only allows users with specified roles to access
 */
export function RoleProtectedRoute({ children, allowedRoles = [] }) {
  const { isAuthenticated, user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <LoadingSpinner text="Loading..." />
  }

  // Not authenticated - redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // No user data available
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Check if user's role is in allowed roles
  const hasAccess = allowedRoles.includes(user.role)

  if (!hasAccess) {
    // User doesn't have required role - redirect to home or default dashboard
    return <Navigate to="/" replace />
  }

  return children
}

/**
 * Public route - redirects to appropriate dashboard if already authenticated
 * Used for login/register pages to prevent authenticated users from accessing them
 */
export function PublicRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <LoadingSpinner text="Loading..." />
  }

  // User is already authenticated
  if (isAuthenticated && user) {
    const dashboards = {
      citizen: '/citizen-dashboard',
      authority: '/authority-dashboard',
      paramedic: '/paramedic-dashboard',
      hospital: '/hospital-dashboard'
    }
    // Redirect to their role dashboard or home
    return <Navigate to={dashboards[user.role] || '/'} replace />
  }

  return children
}

/**
 * Route access checker - validates if user can access a specific route
 * @param {string} path - Route path to check
 * @param {object} user - User object from auth context
 * @returns {boolean} Whether user can access the route
 */
export function canUserAccessRoute(path, user) {
  if (!user) return false
  return canAccessRoute(path, user.role)
}

/**
 * Higher-order component for protecting routes
 * Provides route protection and authorization checks
 */
export function withRouteProtection(Component, requiredRoles = null) {
  return function ProtectedComponent(props) {
    const { isAuthenticated, user, loading } = useAuth()

    if (loading) {
      return <LoadingSpinner text="Loading..." />
    }

    if (!isAuthenticated) {
      return <Navigate to="/login" replace />
    }

    if (requiredRoles && !requiredRoles.includes(user?.role)) {
      return <Navigate to="/" replace />
    }

    return <Component {...props} />
  }
}
