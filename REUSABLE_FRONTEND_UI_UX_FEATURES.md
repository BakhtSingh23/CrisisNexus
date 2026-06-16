# Reusable Frontend/UI/UX Extraction

Scope: frontend only. Everything below is backend-agnostic unless explicitly marked as domain-specific.

## Source Map

These are the files used to extract the reusable UI system:

- [frontend/src/App.jsx](frontend/src/App.jsx)
- [frontend/src/App.css](frontend/src/App.css)
- [frontend/src/index.css](frontend/src/index.css)
- [frontend/src/main.jsx](frontend/src/main.jsx)
- [frontend/src/components/Layout.jsx](frontend/src/components/Layout.jsx)
- [frontend/src/styles/Layout.css](frontend/src/styles/Layout.css)
- [frontend/src/components/Button.jsx](frontend/src/components/Button.jsx)
- [frontend/src/components/Button.css](frontend/src/components/Button.css)
- [frontend/src/components/Card.jsx](frontend/src/components/Card.jsx)
- [frontend/src/components/Card.css](frontend/src/components/Card.css)
- [frontend/src/components/Modal.jsx](frontend/src/components/Modal.jsx)
- [frontend/src/components/Modal.css](frontend/src/components/Modal.css)
- [frontend/src/components/Notification.jsx](frontend/src/components/Notification.jsx)
- [frontend/src/components/Notification.css](frontend/src/components/Notification.css)
- [frontend/src/components/LoadingSpinner.jsx](frontend/src/components/LoadingSpinner.jsx)
- [frontend/src/components/LoadingSpinner.css](frontend/src/components/LoadingSpinner.css)
- [frontend/src/components/LoadingOverlay.jsx](frontend/src/components/LoadingOverlay.jsx)
- [frontend/src/components/LoadingOverlay.css](frontend/src/components/LoadingOverlay.css)
- [frontend/src/components/ThemeToggle.jsx](frontend/src/components/ThemeToggle.jsx)
- [frontend/src/components/ThemeToggle.css](frontend/src/components/ThemeToggle.css)
- [frontend/src/components/ErrorBoundary.jsx](frontend/src/components/ErrorBoundary.jsx)
- [frontend/src/components/ErrorBoundary.css](frontend/src/components/ErrorBoundary.css)
- [frontend/src/components/NetworkStatus.jsx](frontend/src/components/NetworkStatus.jsx)
- [frontend/src/components/NetworkStatus.css](frontend/src/components/NetworkStatus.css)
- [frontend/src/components/ProtectedRoute.jsx](frontend/src/components/ProtectedRoute.jsx)
- [frontend/src/context/ThemeContext.jsx](frontend/src/context/ThemeContext.jsx)
- [frontend/src/context/NotificationContext.jsx](frontend/src/context/NotificationContext.jsx)
- [frontend/src/context/AppStateContext.jsx](frontend/src/context/AppStateContext.jsx)
- [frontend/src/hooks/useCountUp.js](frontend/src/hooks/useCountUp.js)
- [frontend/src/hooks/useStateManagement.js](frontend/src/hooks/useStateManagement.js)
- [frontend/src/hooks/useDemoSimulation.js](frontend/src/hooks/useDemoSimulation.js)
- [frontend/src/pages/Dashboard.jsx](frontend/src/pages/Dashboard.jsx)
- [frontend/src/pages/Dashboard.css](frontend/src/pages/Dashboard.css)
- [frontend/src/pages/Login.jsx](frontend/src/pages/Login.jsx)
- [frontend/src/pages/Login.css](frontend/src/pages/Login.css)
- [frontend/src/pages/ContactUs.jsx](frontend/src/pages/ContactUs.jsx)
- [frontend/src/pages/ContactUs.css](frontend/src/pages/ContactUs.css)
- [frontend/src/components/IncidentDetailModal.jsx](frontend/src/components/IncidentDetailModal.jsx)
- [frontend/src/components/IncidentListItem.jsx](frontend/src/components/IncidentListItem.jsx)
- [frontend/src/components/VerificationForm.jsx](frontend/src/components/VerificationForm.jsx)
- [frontend/src/components/AmbulanceDispatch.jsx](frontend/src/components/AmbulanceDispatch.jsx)
- [frontend/src/components/AmbulanceETA.jsx](frontend/src/components/AmbulanceETA.jsx)
- [frontend/src/components/BedAvailability.jsx](frontend/src/components/BedAvailability.jsx)
- [frontend/src/components/HospitalReadiness.jsx](frontend/src/components/HospitalReadiness.jsx)
- [frontend/src/components/PreArrivalAlerts.jsx](frontend/src/components/PreArrivalAlerts.jsx)
- [frontend/src/components/MapView.jsx](frontend/src/components/MapView.jsx)

## 1. Components

### A. Copy-as-is primitives

These are the safest directly reusable UI files because they are presentation-first and have minimal coupling.

- Button: [frontend/src/components/Button.jsx](frontend/src/components/Button.jsx) + [Button.css](frontend/src/components/Button.css)
- Card: [frontend/src/components/Card.jsx](frontend/src/components/Card.jsx) + [Card.css](frontend/src/components/Card.css)
- Modal: [frontend/src/components/Modal.jsx](frontend/src/components/Modal.jsx) + [Modal.css](frontend/src/components/Modal.css)
- Notification toast stack: [frontend/src/components/Notification.jsx](frontend/src/components/Notification.jsx) + [Notification.css](frontend/src/components/Notification.css)
- Loading spinner and overlay: [LoadingSpinner.jsx](frontend/src/components/LoadingSpinner.jsx), [LoadingOverlay.jsx](frontend/src/components/LoadingOverlay.jsx) + their CSS files
- Theme toggle: [ThemeToggle.jsx](frontend/src/components/ThemeToggle.jsx) + [ThemeToggle.css](frontend/src/components/ThemeToggle.css)
- Error boundary: [ErrorBoundary.jsx](frontend/src/components/ErrorBoundary.jsx) + [ErrorBoundary.css](frontend/src/components/ErrorBoundary.css)
- Network status banner/indicator: [NetworkStatus.jsx](frontend/src/components/NetworkStatus.jsx) + [NetworkStatus.css](frontend/src/components/NetworkStatus.css)

### B. Generic shell and layout patterns

The sidebar/top bar shell is reusable after removing auth-specific navigation data.

Portable shell snippet:

```jsx
import { useEffect, useRef, useState } from 'react';

export function AppShell({ brand = 'App', navItems = [], footerItems = [], onLogout, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onDocClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">{brand}</div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <a key={item.label} className="nav-link" href={item.href}>
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </a>
          ))}
        </nav>

        <div className="sidebar-footer">
          {footerItems.map((item) => (
            <a key={item.label} className="nav-link" href={item.href}>
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </a>
          ))}
          <button className="sidebar-logout-btn" onClick={onLogout}>Logout</button>
        </div>
      </aside>

      <div className="main-wrapper">
        <header className="top-bar">
          <div className="top-bar-search">
            <input placeholder="Search..." />
          </div>

          <div className="tb-dropdown-wrap" ref={menuRef}>
            <button className="top-bar-icon-btn" onClick={() => setMenuOpen((value) => !value)}>
              Menu
            </button>
            {menuOpen && <div className="tb-dropdown"><div className="tb-dd-header">Quick actions</div></div>}
          </div>
        </header>

        <main className="page-body">{children}</main>
      </div>
    </div>
  );
}
```

### C. Reusable component snippets

Button:

```jsx
import './Button.css';

export default function Button({ children, variant = 'primary', size = 'medium', disabled = false, className = '', ...props }) {
  return (
    <button
      className={`btn btn-${variant} btn-${size} ${className}`.trim()}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
```

Card:

```jsx
import './Card.css';

export default function Card({ children, className = '', onClick }) {
  return (
    <div className={`card ${className}`.trim()} onClick={onClick}>
      {children}
    </div>
  );
}
```

Modal:

```jsx
import './Modal.css';

export default function Modal({ isOpen, onClose, title, children, footer }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label={title || 'Dialog'}>
        {title && (
          <div className="modal-header">
            <h2>{title}</h2>
            <button className="modal-close" onClick={onClose} aria-label="Close dialog">x</button>
          </div>
        )}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
```

Notification toast stack:

```jsx
import './Notification.css';

export function NotificationStack({ notifications = [], onDismiss }) {
  return (
    <div className="notification-container">
      {notifications.map((notification) => (
        <div key={notification.id} className={`notification notification-${notification.type}`}>
          <span>{notification.message}</span>
          <button className="notification-close" onClick={() => onDismiss(notification.id)}>x</button>
        </div>
      ))}
    </div>
  );
}
```

Loading spinner:

```jsx
import './LoadingSpinner.css';

export default function LoadingSpinner({ size = 'medium', text = 'Loading...' }) {
  return (
    <div className="loading-spinner-container">
      <div className={`loading-spinner ${size}`.trim()} />
      {text && <p className="loading-text">{text}</p>}
    </div>
  );
}
```

Theme toggle:

```jsx
import { useTheme } from '../context/ThemeContext';
import './ThemeToggle.css';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      className={`theme-toggle ${isDark ? 'dark' : 'light'}`}
      onClick={toggleTheme}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      <div className="theme-toggle-track">
        <span className="theme-toggle-icon sun">sun</span>
        <span className="theme-toggle-icon moon">moon</span>
        <div className="theme-toggle-thumb" />
      </div>
    </button>
  );
}
```

Error boundary:

```jsx
import React from 'react';
import './ErrorBoundary.css';

export default class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null, errorInfo: null, errorCount: 0 };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    this.setState((prev) => ({ error, errorInfo, errorCount: prev.errorCount + 1 }));
    if (typeof this.props.onError === 'function') this.props.onError(error, errorInfo);
  }

  resetError = () => this.setState({ hasError: false, error: null, errorInfo: null });

  render() {
    if (!this.state.hasError) return this.props.children;

    if (typeof this.props.fallback === 'function') {
      return this.props.fallback({ error: this.state.error, resetError: this.resetError, errorCount: this.state.errorCount });
    }

    return <div className="error-boundary-container"><div className="error-boundary-content">Error</div></div>;
  }
}
```

Network status:

```jsx
import { useContext, useEffect, useState } from 'react';
import { AppStateContext } from '../context/AppStateContext';
import './NetworkStatus.css';

export default function NetworkStatus() {
  const appState = useContext(AppStateContext);
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    if (!appState.network.isOnline) {
      setShowMessage(true);
      return;
    }

    const timer = setTimeout(() => setShowMessage(false), 3000);
    return () => clearTimeout(timer);
  }, [appState.network.isOnline]);

  if (!appState.network.isOnline && showMessage) {
    return <div className="network-status offline"><div className="network-content">You're offline</div></div>;
  }

  if (appState.network.isOnline && !showMessage) {
    return <div className="network-status-indicator"><span className="indicator-dot" /></div>;
  }

  return null;
}
```

### D. Domain-specific components that still have reusable UI structure

These components are worth copying for their layout, validation, and interaction patterns, but they currently depend on project services or sockets. Remove the service calls and keep the view/state structure.

- [IncidentDetailModal.jsx](frontend/src/components/IncidentDetailModal.jsx) - modal layout, history timeline, update feed
- [VerificationForm.jsx](frontend/src/components/VerificationForm.jsx) - validation, radio grid, range slider, checklist
- [AmbulanceDispatch.jsx](frontend/src/components/AmbulanceDispatch.jsx) - selection form, detail preview, dual slider fields
- [IncidentListItem.jsx](frontend/src/components/IncidentListItem.jsx) - badges, metadata rows, action hints
- [AmbulanceETA.jsx](frontend/src/components/AmbulanceETA.jsx) - sortable list, ETA progress, empty state
- [BedAvailability.jsx](frontend/src/components/BedAvailability.jsx) - occupancy stats, warning banners, confirmation flow
- [HospitalReadiness.jsx](frontend/src/components/HospitalReadiness.jsx) - status picker, preview, history, guidelines
- [PreArrivalAlerts.jsx](frontend/src/components/PreArrivalAlerts.jsx) - expandable alert cards, mark-read and dismiss actions
- [MapView.jsx](frontend/src/components/MapView.jsx) - map markers, popups, polylines, current-location watch

### E. Layout shell files to copy or adapt

- [Dashboard.jsx](frontend/src/pages/Dashboard.jsx) + [Dashboard.css](frontend/src/pages/Dashboard.css) for stat cards, side panels, chart cards
- [Login.jsx](frontend/src/pages/Login.jsx) + [Login.css](frontend/src/pages/Login.css) for centered auth cards, animated background, form layout
- [ContactUs.jsx](frontend/src/pages/ContactUs.jsx) + [ContactUs.css](frontend/src/pages/ContactUs.css) for hero banner, grid cards, contact form

## 2. Styles

### A. Design tokens

The visual identity is driven by CSS custom properties in [frontend/src/index.css](frontend/src/index.css).

Core theme groups:

- Surfaces: `--bg-deep`, `--sidebar-bg`, `--card-bg`, `--card-border`, `--input-bg`
- Accent system: `--accent`, `--accent-hover`, `--accent-light`, `--accent-glow`
- Text: `--text-primary`, `--text-secondary`, `--text-muted`
- Status: `--green`, `--red`, `--yellow`, `--blue`
- Overlays and motion: `--overlay-bg`, `--hover-bg`, `--hover-border`, `--shadow-color`, `--shadow-lg`
- Gradients: `--gradient-header`, `--gradient-hero`, `--error-bg`
- Components: notification, modal, error, network, loading, and toggle tokens

Portable token block:

```css
:root,
[data-theme='dark'] {
  --bg-deep: #0d0f17;
  --sidebar-bg: #13151f;
  --card-bg: #1a1d2e;
  --card-border: #262940;
  --input-bg: #1e2135;

  --accent: #6c47ff;
  --accent-hover: #7d5bff;
  --accent-light: rgba(108, 71, 255, 0.18);
  --accent-glow: rgba(108, 71, 255, 0.35);

  --text-primary: #e8eaf6;
  --text-secondary: #8b8fa8;
  --text-muted: #555870;

  --green: #00d26a;
  --red: #ff4d6d;
  --yellow: #ffd166;
  --blue: #4fc3f7;

  --overlay-bg: rgba(0, 0, 0, 0.55);
  --hover-bg: rgba(108, 71, 255, 0.10);
  --hover-border: rgba(108, 71, 255, 0.30);
  --shadow-color: rgba(0, 0, 0, 0.40);
  --shadow-lg: 0 16px 48px rgba(0, 0, 0, 0.5);
  --gradient-header: linear-gradient(135deg, #6c47ff 0%, #a855f7 100%);
  --gradient-hero: linear-gradient(135deg, #1e1648 0%, #2e2060 50%, #3a2872 100%);

  --notif-info-bg: rgba(59, 130, 246, 0.12);
  --notif-info-border: #3b82f6;
  --notif-info-text: #93bbfd;
  --notif-success-bg: rgba(0, 210, 106, 0.12);
  --notif-success-border: #00d26a;
  --notif-success-text: #6ee7a0;
  --notif-warning-bg: rgba(255, 209, 102, 0.12);
  --notif-warning-border: #ffd166;
  --notif-warning-text: #ffd166;
  --notif-error-bg: rgba(255, 77, 109, 0.12);
  --notif-error-border: #ff4d6d;
  --notif-error-text: #ff8fa3;
  --notif-base-bg: var(--card-bg);
  --notif-base-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);

  --modal-bg: var(--card-bg);
  --modal-border: var(--card-border);
  --modal-header-border: var(--card-border);
  --modal-close: var(--text-secondary);
  --modal-close-hover: var(--text-primary);
  --modal-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);

  --error-bg: linear-gradient(135deg, #1e1648 0%, #2e2060 100%);
  --error-card-bg: var(--card-bg);
  --error-title: var(--text-primary);
  --error-desc: var(--text-secondary);
  --error-details-bg: var(--input-bg);
  --error-details-border: var(--card-border);
  --error-stack-bg: #0d0f17;
  --error-stack-text: #68d391;

  --network-offline-bg: rgba(255, 77, 109, 0.12);
  --network-offline-border: rgba(255, 77, 109, 0.4);
  --network-title: #ff8fa3;
  --network-message: #ff4d6d;

  --spinner-ring: var(--accent);
  --spinner-msg: var(--text-secondary);
  --loading-overlay-bg: rgba(0, 0, 0, 0.5);

  --toggle-bg: #333654;
  --toggle-active: var(--accent);
  --disabled-input: rgba(30, 33, 53, 0.5);

  --primary-color: #6c47ff;
  --secondary-color: #6c47ff;
  --danger-color: #ff4d6d;
  --success-color: #00d26a;
  --warning-color: #ffd166;
  --text-color: #e8eaf6;
  --bg-color: #0d0f17;
  --border-color: #262940;

  color-scheme: dark;
}

[data-theme='light'] {
  --bg-deep: #f0f4f8;
  --sidebar-bg: #ffffff;
  --card-bg: #ffffff;
  --card-border: #e2e8f0;
  --input-bg: #f7f9fc;

  --accent: #4f46e5;
  --accent-hover: #4338ca;
  --accent-light: rgba(79, 70, 229, 0.10);
  --accent-glow: rgba(79, 70, 229, 0.20);

  --text-primary: #1e293b;
  --text-secondary: #64748b;
  --text-muted: #94a3b8;

  --green: #16a34a;
  --red: #dc2626;
  --yellow: #d97706;
  --blue: #2563eb;

  --overlay-bg: rgba(15, 23, 42, 0.40);
  --hover-bg: rgba(79, 70, 229, 0.06);
  --hover-border: rgba(79, 70, 229, 0.25);
  --shadow-color: rgba(0, 0, 0, 0.06);
  --shadow-lg: 0 16px 48px rgba(0, 0, 0, 0.08);
  --gradient-header: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  --gradient-hero: linear-gradient(135deg, #4f46e5 0%, #6366f1 50%, #7c3aed 100%);

  --notif-info-bg: #eff6ff;
  --notif-info-border: #3b82f6;
  --notif-info-text: #1e40af;
  --notif-success-bg: #f0fdf4;
  --notif-success-border: #16a34a;
  --notif-success-text: #166534;
  --notif-warning-bg: #fffbeb;
  --notif-warning-border: #d97706;
  --notif-warning-text: #92400e;
  --notif-error-bg: #fef2f2;
  --notif-error-border: #dc2626;
  --notif-error-text: #991b1b;
  --notif-base-bg: #ffffff;
  --notif-base-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);

  --modal-bg: #ffffff;
  --modal-border: #e2e8f0;
  --modal-header-border: #f1f5f9;
  --modal-close: #94a3b8;
  --modal-close-hover: #1e293b;
  --modal-shadow: 0 20px 60px rgba(0, 0, 0, 0.12);

  --error-bg: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
  --error-card-bg: #ffffff;
  --error-title: #1e293b;
  --error-desc: #64748b;
  --error-details-bg: #f8fafc;
  --error-details-border: #e2e8f0;
  --error-stack-bg: #1e293b;
  --error-stack-text: #68d391;

  --network-offline-bg: #fef2f2;
  --network-offline-border: #fca5a5;
  --network-title: #dc2626;
  --network-message: #991b1b;

  --spinner-ring: var(--accent);
  --spinner-msg: var(--text-secondary);
  --loading-overlay-bg: rgba(255, 255, 255, 0.7);

  --toggle-bg: #cbd5e1;
  --toggle-active: var(--accent);
  --disabled-input: rgba(241, 245, 249, 0.8);

  --primary-color: #4f46e5;
  --secondary-color: #4f46e5;
  --danger-color: #dc2626;
  --success-color: #16a34a;
  --warning-color: #d97706;
  --text-color: #1e293b;
  --bg-color: #f0f4f8;
  --border-color: #e2e8f0;

  color-scheme: light;
}
```

### B. Utility class catalog

The most reusable utility classes come from the following files:

- Shell and navigation: [Layout.css](frontend/src/styles/Layout.css)
- Cards: [Card.css](frontend/src/components/Card.css)
- Buttons: [Button.css](frontend/src/components/Button.css)
- Modals: [Modal.css](frontend/src/components/Modal.css)
- Toasts: [Notification.css](frontend/src/components/Notification.css)
- Loading: [LoadingSpinner.css](frontend/src/components/LoadingSpinner.css) and [LoadingOverlay.css](frontend/src/components/LoadingOverlay.css)
- Network: [NetworkStatus.css](frontend/src/components/NetworkStatus.css)
- Error boundary: [ErrorBoundary.css](frontend/src/components/ErrorBoundary.css)
- Dashboard: [Dashboard.css](frontend/src/pages/Dashboard.css)
- Auth hero/form: [Login.css](frontend/src/pages/Login.css)
- Contact cards/form: [ContactUs.css](frontend/src/pages/ContactUs.css)

Reusable class groups:

- Shell: `app-shell`, `sidebar`, `sidebar-nav`, `nav-link`, `main-wrapper`, `top-bar`, `tb-dropdown`, `live-strip`, `page-body`
- Card surfaces: `card`, `stat-card`, `chart-card`, `panel-card`, `contact-category-card`, `contact-form-card`, `eta-card`, `beds-card`, `readiness-card`, `alerts-card`
- Forms: `form-group`, `input-with-range`, `form-section`, `contact-form-field`, `contact-form-grid`, `status-form`, `action-form`
- Feedback: `notification`, `loading-overlay`, `loading-spinner`, `network-status`, `error-boundary-container`, `modal-overlay`
- Badges and state: `status-badge`, `severity-badge`, `badge-new`, `notif-badge`, `live-indicator`, `status-online`

### C. Portable core CSS snippet

```css
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color: var(--text-primary);
  background-color: var(--bg-deep);
  transition: background-color 0.3s ease, color 0.3s ease;
}

.card {
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: 16px;
  padding: 22px 20px;
  color: var(--text-primary);
  transition: all 0.2s;
}

.card:hover {
  border-color: var(--accent-light);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
}

.btn {
  padding: 0.5rem 1.1rem;
  border: none;
  border-radius: 10px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 0.875rem;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
```

## 3. Layouts

### A. Responsive patterns present in the codebase

- Sidebar collapses from a full navigation rail to an icon-only rail at 900px
- Top bar search hides on narrow screens at 600px
- Dashboard stat cards switch from 4 columns to 2 columns and then stack
- Right-side dashboard panels shift from vertical to horizontal and then stack again
- Contact page grids use auto-fit with minmax columns so cards reflow naturally
- Login page uses a centered card with decorative background layers and tight mobile padding

### B. Portable layout skeleton

```css
.app-shell {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: var(--bg-deep);
}

.sidebar {
  width: 240px;
  min-width: 240px;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--card-border);
  background: var(--sidebar-bg);
}

.main-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.top-bar {
  height: 64px;
  display: flex;
  align-items: center;
  padding: 0 28px;
  border-bottom: 1px solid var(--card-border);
  background: var(--sidebar-bg);
}

.page-body {
  flex: 1;
  overflow-y: auto;
  padding: 28px;
}

@media (max-width: 900px) {
  .sidebar {
    width: 62px;
    min-width: 62px;
  }
}

@media (max-width: 600px) {
  .top-bar-search {
    display: none;
  }

  .page-body {
    padding: 16px;
  }
}
```

### C. Dashboard grid pattern

```css
.dash-page {
  display: flex;
  gap: 24px;
  min-height: 100%;
  align-items: flex-start;
}

.dash-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.dash-right {
  width: 260px;
  min-width: 260px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.stat-cards-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

@media (max-width: 1100px) {
  .stat-cards-row {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 900px) {
  .dash-page {
    flex-direction: column;
  }

  .dash-right {
    width: 100%;
    min-width: 0;
    flex-direction: row;
  }
}

@media (max-width: 600px) {
  .stat-cards-row {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }

  .dash-right {
    flex-direction: column;
  }
}
```

### D. Form-grid pattern

```css
.contact-form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 18px;
}

.contact-form-full {
  grid-column: 1 / -1;
}

.contact-categories {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(480px, 1fr));
  gap: 24px;
}
```

## 4. Interactivity

### A. State patterns extracted

- Theme persistence via `localStorage` and `data-theme` on `document.documentElement`
- Notification stack with auto-dismiss timers and manual dismiss
- Outside-click closure for dropdown menus
- Clock updates with `setInterval` for the live time strip
- Count-up animation for dashboard metrics with `requestAnimationFrame`
- Loading state registry with shared app-state context
- Network online/offline listeners and retry queues
- Form validation and inline error clearing
- Clipboard copy feedback in contact cards
- Route protection and role gating with React Router

### B. Theme context

```jsx
import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('app-theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('app-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
}
```

### C. Notification context

```jsx
import { createContext, useCallback, useContext, useState } from 'react';

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([]);

  const addNotification = useCallback((message, type = 'info', duration = 5000) => {
    const id = Date.now();
    setNotifications((prev) => [...prev, { id, message, type }]);

    if (duration > 0) {
      setTimeout(() => {
        setNotifications((prev) => prev.filter((item) => item.id !== id));
      }, duration);
    }

    return id;
  }, []);

  const removeNotification = useCallback((id) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return (
    <NotificationContext.Provider value={{ notifications, addNotification, removeNotification }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotification must be used within NotificationProvider');
  return context;
}
```

### D. App state context

```jsx
import React, { createContext, useCallback, useEffect, useState } from 'react';

export const AppStateContext = createContext();

export function AppStateProvider({ children }) {
  const [loadingStates, setLoadingStates] = useState({});
  const [errors, setErrors] = useState({});
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [retryQueues, setRetryQueues] = useState({});
  const [sessionExpired, setSessionExpired] = useState(false);
  const [isSessionRestoring, setIsSessionRestoring] = useState(false);

  const setLoading = useCallback((key, loading) => {
    setLoadingStates((prev) => ({ ...prev, [key]: loading }));
  }, []);

  const setError = useCallback((key, error) => {
    setErrors((prev) => ({ ...prev, [key]: error }));
  }, []);

  const clearError = useCallback((key) => {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const value = {
    loading: { set: setLoading, states: loadingStates },
    errors: { set: setError, clear: clearError, all: errors },
    network: { isOnline, isOffline: !isOnline },
    retry: { queues: retryQueues, add: (key, operation) => setRetryQueues((prev) => ({ ...prev, [key]: operation })) },
    session: {
      isExpired: sessionExpired,
      isRestoring: isSessionRestoring,
      markExpired: () => setSessionExpired(true),
      clearExpired: () => setSessionExpired(false),
      restore: () => setIsSessionRestoring(true)
    }
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}
```

### E. Count-up animation

```jsx
import { useEffect, useRef, useState } from 'react';

export function useCountUp(target, duration = 1500, delay = 0) {
  const [count, setCount] = useState(0);
  const startTimeRef = useRef(null);
  const frameRef = useRef(null);

  useEffect(() => {
    startTimeRef.current = null;

    const timeout = setTimeout(() => {
      const animate = (timestamp) => {
        if (!startTimeRef.current) startTimeRef.current = timestamp;
        const elapsed = timestamp - startTimeRef.current;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCount(Math.floor(eased * target));

        if (progress < 1) {
          frameRef.current = requestAnimationFrame(animate);
        } else {
          setCount(target);
        }
      };

      frameRef.current = requestAnimationFrame(animate);
    }, delay);

    return () => {
      clearTimeout(timeout);
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [target, duration, delay]);

  return count;
}
```

### F. Reusable hooks from useStateManagement.js

The following hooks are generic and can be reused in other apps:

- `useLoadingState(key)` - shared loading state controller
- `useAsync(asyncFunction, dependencies)` - async data lifecycle management
- `useRetry(operation, options)` - exponential backoff retry helper
- `useErrorHandler()` - keyed error registry
- `useNetworkStatus()` - online/offline flag with offline memory
- `useSessionStatus()` - session expiry/restore state
- `useDebouncedValue(value, delay)` - search/filter debouncing
- `useThrottledValue(value, interval)` - scroll/resize throttling
- `usePrevious(value)` - previous-value access
- `useMountedState()` - mounted guard for async cleanup

### G. Demo simulation helpers

`useDemoSimulation.js` is domain-specific, but these helper ideas are reusable:

- Haversine distance calculation for nearest-resource selection
- Normalizing coordinates from multiple object shapes
- Step-based interpolation for marker movement
- Route polyline generation
- ETA countdown state

## 5. Accessibility helpers

### A. Existing accessibility patterns already present

- Labels are associated with inputs using `htmlFor`
- Required fields are marked with `required`
- Theme toggle includes an `aria-label`
- Modal overlay can be closed by clicking outside the panel
- Notification and status messaging uses clear, short text
- Form controls use disabled states during async submission

### B. Copy-ready helper layer

```css
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### C. Accessible modal pattern

When copying [Modal.jsx](frontend/src/components/Modal.jsx), keep:

- `role="dialog"`
- `aria-modal="true"`
- escape-key close handling if you want keyboard dismissal
- focusable close button with `aria-label`
- overlay click that does not close when content is clicked

### D. Accessible form pattern

When copying the form components:

- Keep labels above or linked to controls
- Preserve `autoComplete` on login fields
- Use inline error messages near the relevant input
- Disable submit buttons during loading
- Use helper text for range sliders and character counts

## Directly reusable bundle

If you want the smallest portable subset, copy these files first:

- [frontend/src/components/Button.jsx](frontend/src/components/Button.jsx)
- [frontend/src/components/Card.jsx](frontend/src/components/Card.jsx)
- [frontend/src/components/Modal.jsx](frontend/src/components/Modal.jsx)
- [frontend/src/components/LoadingSpinner.jsx](frontend/src/components/LoadingSpinner.jsx)
- [frontend/src/components/ThemeToggle.jsx](frontend/src/components/ThemeToggle.jsx)
- [frontend/src/components/Notification.jsx](frontend/src/components/Notification.jsx)
- [frontend/src/components/ErrorBoundary.jsx](frontend/src/components/ErrorBoundary.jsx)
- [frontend/src/context/ThemeContext.jsx](frontend/src/context/ThemeContext.jsx)
- [frontend/src/context/NotificationContext.jsx](frontend/src/context/NotificationContext.jsx)
- [frontend/src/hooks/useCountUp.js](frontend/src/hooks/useCountUp.js)
- [frontend/src/context/AppStateContext.jsx](frontend/src/context/AppStateContext.jsx)
- [frontend/src/hooks/useStateManagement.js](frontend/src/hooks/useStateManagement.js)

## Summary

The reusable frontend surface breaks down into three layers:

- Pure primitives: Button, Card, Modal, Toast, Spinner, Theme Toggle, Error Boundary
- Shared infrastructure: theme context, notification context, app-state context, route guards, count-up and async hooks
- Domain UI patterns: dashboard panels, auth card, contact grid, hospital/incident forms, map markers, and alert cards

Everything above is safe to transplant if you remove the project-specific service imports and socket/API wiring from the domain components.