import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getNavigationForRole, ROLES, ROUTES } from '../config/routes'
import { useState, useEffect, useRef } from 'react'
import ThemeToggle from './ThemeToggle'
import '../styles/Layout.css'

/* ── sample notifications (replace with real API data later) ── */
const SAMPLE_NOTIFICATIONS = [
  { id: 1, icon: '🚨', title: 'New Incident Reported', desc: 'Road accident on NH-48, Gurugram', time: '2 min ago', unread: true },
  { id: 2, icon: '🚑', title: 'Ambulance Dispatched', desc: 'Unit AMB-04 dispatched to Sector 12', time: '8 min ago', unread: true },
  { id: 3, icon: '🏥', title: 'Hospital Alert', desc: 'City General ICU at 90% capacity', time: '15 min ago', unread: true },
  { id: 4, icon: '✅', title: 'Incident Resolved', desc: 'Fire incident at MG Road closed', time: '1 hr ago', unread: false },
  { id: 5, icon: '📋', title: 'Report Ready', desc: 'Weekly incident summary generated', time: '3 hr ago', unread: false },
]

function Layout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [currentTime, setCurrentTime] = useState(new Date())

  /* dropdown open states */
  const [notifOpen, setNotifOpen]   = useState(false)
  const [quickOpen, setQuickOpen]   = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifications, setNotifications] = useState(SAMPLE_NOTIFICATIONS)

  const notifRef   = useRef(null)
  const quickRef   = useRef(null)
  const profileRef = useRef(null)

  /* clock */
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  /* close dropdowns on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current   && !notifRef.current.contains(e.target))   setNotifOpen(false)
      if (quickRef.current   && !quickRef.current.contains(e.target))   setQuickOpen(false)
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const isActive = (path) => location.pathname === path
  const navigationItems = user ? getNavigationForRole(user.role) : []

  const handleLogout = () => { logout(); navigate('/login') }

  const getRoleLabel = () => ({
    [ROLES.CITIZEN]: 'Citizen',
    [ROLES.AUTHORITY]: 'Authority',
    [ROLES.PARAMEDIC]: 'Paramedic',
    [ROLES.HOSPITAL]: 'Hospital',
    [ROLES.ADMIN]: 'Admin'
  })[user?.role] || user?.role || ''

  const getInitials = () => (user?.name || user?.email || 'U').substring(0, 2).toUpperCase()

  const formatTime = (d) =>
    d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })

  const formatDate = (d) =>
    d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

  const unreadCount = notifications.filter(n => n.unread).length

  const markAllRead = () => setNotifications(prev => prev.map(n => ({ ...n, unread: false })))

  const footerItems = [
    { label: 'Settings',    path: ROUTES.SETTINGS    || '/settings',    icon: '⚙️' },
    { label: 'Contact us',  path: ROUTES.CONTACT_US  || '/contact-us',  icon: '💬' }
  ]

  const QUICK_LINKS = [
    { label: 'Dashboard',        path: '/',                icon: '📊' },
    { label: 'Report Incident',  path: ROUTES.INCIDENTS,  icon: '🆘' },
    { label: 'Find Ambulance',   path: ROUTES.AMBULANCES, icon: '🚑' },
    { label: 'Hospitals',        path: ROUTES.HOSPITALS,  icon: '🏥' },
    { label: 'Reports',          path: ROUTES.REPORTS,    icon: '📋' },
    { label: 'Settings',         path: ROUTES.SETTINGS,   icon: '⚙️' },
  ]

  return (
    <div className="app-shell">
      {/* ===== SIDEBAR ===== */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <Link to="/">
            <span className="sidebar-logo-icon">🚨</span>
            <span className="sidebar-logo-text">
              <span className="sidebar-logo-name">CrisisNexus</span>
              <span className="sidebar-logo-sub">Emergency Response</span>
            </span>
          </Link>
        </div>

        <nav className="sidebar-nav">
          <span className="sidebar-nav-label">Main Menu</span>
          {navigationItems.map((item) => (
            <Link key={item.path} to={item.path}
              className={isActive(item.path) ? 'nav-link active' : 'nav-link'}>
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="sidebar-nav-label">Support</span>
          {footerItems.map((item) => (
            <Link key={item.label} to={item.path} className="nav-link">
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </Link>
          ))}
          <button className="sidebar-logout-btn" onClick={handleLogout}>
            <span className="nav-icon">🚪</span>
            <span className="nav-label">Logout</span>
          </button>
        </div>

        {user && (
          <div className="sidebar-user-card">
            <div className="sidebar-user-avatar">{getInitials()}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user.name || user.email}</div>
              <div className="sidebar-user-role">{getRoleLabel()}</div>
            </div>
          </div>
        )}
      </aside>

      {/* ===== MAIN WRAPPER ===== */}
      <div className="main-wrapper">
        {/* Top bar */}
        <div className="top-bar">
          <div className="top-bar-search">
            <span className="top-bar-search-icon">🔍</span>
            <input type="text" placeholder="Search..." />
          </div>

          <div className="top-bar-right">
            {/* Date display */}
            <div className="topbar-date-pill">
              <span className="topbar-date-icon">📅</span>
              {formatDate(currentTime)}
            </div>

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* ── Notifications ── */}
            <div className="tb-dropdown-wrap" ref={notifRef}>
              <div
                className={`top-bar-icon-btn${notifOpen ? ' active' : ''}`}
                title="Notifications"
                onClick={() => { setNotifOpen(o => !o); setQuickOpen(false); setProfileOpen(false) }}
              >
                🔔
                {unreadCount > 0 && <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </div>

              {notifOpen && (
                <div className="tb-dropdown notif-dropdown">
                  <div className="tb-dd-header">
                    <span>Notifications</span>
                    {unreadCount > 0 && (
                      <button className="tb-dd-action" onClick={markAllRead}>Mark all read</button>
                    )}
                  </div>
                  <div className="tb-dd-body">
                    {notifications.map(n => (
                      <div key={n.id} className={`notif-item${n.unread ? ' unread' : ''}`}>
                        <span className="notif-item-icon">{n.icon}</span>
                        <div className="notif-item-content">
                          <div className="notif-item-title">{n.title}</div>
                          <div className="notif-item-desc">{n.desc}</div>
                          <div className="notif-item-time">{n.time}</div>
                        </div>
                        {n.unread && <span className="notif-unread-dot" />}
                      </div>
                    ))}
                  </div>
                  <div className="tb-dd-footer">
                    <Link to={ROUTES.REPORTS} onClick={() => setNotifOpen(false)}>View all activity →</Link>
                  </div>
                </div>
              )}
            </div>

            {/* ── Quick Links ── */}
            <div className="tb-dropdown-wrap" ref={quickRef}>
              <div
                className={`top-bar-icon-btn${quickOpen ? ' active' : ''}`}
                title="Quick Links"
                onClick={() => { setQuickOpen(o => !o); setNotifOpen(false); setProfileOpen(false) }}
              >
                ⊞
              </div>

              {quickOpen && (
                <div className="tb-dropdown quick-dropdown">
                  <div className="tb-dd-header"><span>Quick Links</span></div>
                  <div className="quick-grid">
                    {QUICK_LINKS.map(ql => (
                      <Link
                        key={ql.path}
                        to={ql.path}
                        className="quick-link-item"
                        onClick={() => setQuickOpen(false)}
                      >
                        <span className="quick-link-icon">{ql.icon}</span>
                        <span className="quick-link-label">{ql.label}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ── Avatar / Profile ── */}
            <div className="tb-dropdown-wrap" ref={profileRef}>
              <div
                className={`top-bar-avatar${profileOpen ? ' active' : ''}`}
                title={user?.email}
                onClick={() => { setProfileOpen(o => !o); setNotifOpen(false); setQuickOpen(false) }}
              >
                {getInitials()}
              </div>

              {profileOpen && (
                <div className="tb-dropdown profile-dropdown">
                  <div className="profile-dd-top">
                    <div className="profile-dd-avatar">{getInitials()}</div>
                    <div>
                      <div className="profile-dd-name">{user?.name || user?.email}</div>
                      <div className="profile-dd-email">{user?.email}</div>
                      <span className="profile-dd-role">{getRoleLabel()}</span>
                    </div>
                  </div>
                  <div className="tb-dd-divider" />
                  <div className="profile-dd-links">
                    <Link to={ROUTES.SETTINGS} className="profile-dd-item" onClick={() => setProfileOpen(false)}>
                      <span>⚙️</span> Settings
                    </Link>
                    <Link to={ROUTES.CONTACT_US} className="profile-dd-item" onClick={() => setProfileOpen(false)}>
                      <span>💬</span> Contact Support
                    </Link>
                  </div>
                  <div className="tb-dd-divider" />
                  <button className="profile-dd-logout" onClick={handleLogout}>
                    🚪 Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Live status strip */}
        <div className="live-strip">
          <div className="live-strip-left">
            <span className="live-indicator">
              <span className="live-dot"></span>
              LIVE
            </span>
            <span className="status-online">
              <span className="status-dot-green"></span>
              All Systems Operational
            </span>
            <span style={{ color: 'var(--text-muted)' }}>|</span>
            <span>🚨 Emergency Response Active</span>
            <span style={{ color: 'var(--text-muted)' }}>|</span>
            <span>📡 Real-time Monitoring</span>
          </div>
          <div className="live-strip-right">
            ⏱ {formatTime(currentTime)}
          </div>
        </div>

        {/* Page content */}
        <main className="page-body">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default Layout

