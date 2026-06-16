/**
 * Route configuration with role-based access control
 */

export const ROUTES = {
  // Public routes
  LOGIN: '/login',
  REGISTER: '/register',

  // Protected routes
  HOME: '/',
  INCIDENTS: '/incidents',
  AMBULANCES: '/ambulances',
  HOSPITALS: '/hospitals',
  REPORTS: '/reports',

  // Role-specific dashboards
  CITIZEN_DASHBOARD: '/citizen-dashboard',
  AUTHORITY_DASHBOARD: '/authority-dashboard',
  PARAMEDIC_DASHBOARD: '/paramedic-dashboard',
  HOSPITAL_DASHBOARD: '/hospital-dashboard',

  // Admin routes (for future use)
  ADMIN_PANEL: '/admin',
  SETTINGS: '/settings',
  CONTACT_US: '/contact-us'
}

/**
 * Role definitions
 */
export const ROLES = {
  CITIZEN: 'citizen',
  AUTHORITY: 'authority',
  PARAMEDIC: 'paramedic',
  HOSPITAL: 'hospital',
  ADMIN: 'admin'
}

/**
 * Route access control configuration
 * Defines which roles can access which routes
 */
export const ROUTE_ACCESS = {
  // Public routes (no authentication required)
  [ROUTES.LOGIN]: {
    public: true,
    roles: []
  },
  [ROUTES.REGISTER]: {
    public: true,
    roles: []
  },

  // Protected routes - all authenticated users
  [ROUTES.HOME]: {
    public: false,
    roles: [ROLES.CITIZEN, ROLES.AUTHORITY, ROLES.PARAMEDIC, ROLES.HOSPITAL]
  },
  [ROUTES.INCIDENTS]: {
    public: false,
    roles: [ROLES.CITIZEN, ROLES.AUTHORITY, ROLES.PARAMEDIC]
  },
  [ROUTES.AMBULANCES]: {
    public: false,
    roles: [ROLES.AUTHORITY, ROLES.PARAMEDIC, ROLES.HOSPITAL]
  },
  [ROUTES.HOSPITALS]: {
    public: false,
    roles: [ROLES.AUTHORITY, ROLES.HOSPITAL, ROLES.PARAMEDIC]
  },
  [ROUTES.REPORTS]: {
    public: false,
    roles: [ROLES.AUTHORITY, ROLES.HOSPITAL]
  },

  // Role-specific dashboards
  [ROUTES.CITIZEN_DASHBOARD]: {
    public: false,
    roles: [ROLES.CITIZEN]
  },
  [ROUTES.AUTHORITY_DASHBOARD]: {
    public: false,
    roles: [ROLES.AUTHORITY]
  },
  [ROUTES.PARAMEDIC_DASHBOARD]: {
    public: false,
    roles: [ROLES.PARAMEDIC]
  },
  [ROUTES.HOSPITAL_DASHBOARD]: {
    public: false,
    roles: [ROLES.HOSPITAL]
  },

  // Admin routes
  [ROUTES.ADMIN_PANEL]: {
    public: false,
    roles: [ROLES.ADMIN]
  },
  [ROUTES.SETTINGS]: {
    public: false,
    roles: [ROLES.CITIZEN, ROLES.AUTHORITY, ROLES.PARAMEDIC, ROLES.HOSPITAL]
  },
  [ROUTES.CONTACT_US]: {
    public: false,
    roles: [ROLES.CITIZEN, ROLES.AUTHORITY, ROLES.PARAMEDIC, ROLES.HOSPITAL]
  }
}

/**
 * Navigation menu configuration by role
 */
export const ROLE_NAVIGATION = {
  [ROLES.CITIZEN]: [
    { label: 'Dashboard', path: ROUTES.CITIZEN_DASHBOARD, icon: '📊' },
    { label: 'Report Incident', path: ROUTES.INCIDENTS, icon: '🆘' },
    { label: 'Find Ambulance', path: ROUTES.AMBULANCES, icon: '🚑' },
    { label: 'Recent Incidents', path: ROUTES.REPORTS, icon: '🕒' }
  ],
  [ROLES.AUTHORITY]: [
    { label: 'Dashboard', path: ROUTES.AUTHORITY_DASHBOARD, icon: '📊' },
    { label: 'Incidents', path: ROUTES.INCIDENTS, icon: '🆘' },
    { label: 'Ambulances', path: ROUTES.AMBULANCES, icon: '🚑' },
    { label: 'Hospitals', path: ROUTES.HOSPITALS, icon: '🏥' },
    { label: 'Reports', path: ROUTES.REPORTS, icon: '📋' }
  ],
  [ROLES.PARAMEDIC]: [
    { label: 'Dashboard', path: ROUTES.PARAMEDIC_DASHBOARD, icon: '📊' },
    { label: 'Incidents', path: ROUTES.INCIDENTS, icon: '🆘' },
    { label: 'Ambulances', path: ROUTES.AMBULANCES, icon: '🚑' },
    { label: 'Hospitals', path: ROUTES.HOSPITALS, icon: '🏥' }
  ],
  [ROLES.HOSPITAL]: [
    { label: 'Dashboard', path: ROUTES.HOSPITAL_DASHBOARD, icon: '📊' },
    { label: 'Ambulances', path: ROUTES.AMBULANCES, icon: '🚑' },
    { label: 'Hospitals', path: ROUTES.HOSPITALS, icon: '🏥' },
    { label: 'Reports', path: ROUTES.REPORTS, icon: '📋' }
  ]
}

/**
 * Default dashboard route for each role
 */
export const DEFAULT_DASHBOARD = {
  [ROLES.CITIZEN]: ROUTES.CITIZEN_DASHBOARD,
  [ROLES.AUTHORITY]: ROUTES.AUTHORITY_DASHBOARD,
  [ROLES.PARAMEDIC]: ROUTES.PARAMEDIC_DASHBOARD,
  [ROLES.HOSPITAL]: ROUTES.HOSPITAL_DASHBOARD
}

/**
 * Check if a user can access a route
 * @param {string} route - Route path to check
 * @param {string} userRole - User's role
 * @returns {boolean} Whether user can access the route
 */
export function canAccessRoute(route, userRole) {
  const routeConfig = ROUTE_ACCESS[route]
  
  if (!routeConfig) {
    return false // Route doesn't exist
  }

  if (routeConfig.public) {
    return true // Public route
  }

  return routeConfig.roles.includes(userRole)
}

/**
 * Get navigation items for a user role
 * @param {string} userRole - User's role
 * @returns {array} Array of navigation items
 */
export function getNavigationForRole(userRole) {
  return ROLE_NAVIGATION[userRole] || []
}

/**
 * Get default dashboard for a role
 * @param {string} userRole - User's role
 * @returns {string} Dashboard route for the role
 */
export function getDefaultDashboard(userRole) {
  return DEFAULT_DASHBOARD[userRole] || ROUTES.HOME
}
