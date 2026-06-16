import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import './Settings.css'

export default function Settings() {
  const { user } = useAuth()

  /* ─── Profile state ─── */
  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    role: user?.role || 'citizen',
  })
  const [profileSaved, setProfileSaved] = useState(false)

  /* ─── Notifications state ─── */
  const [notifications, setNotifications] = useState(() => {
    try {
      const stored = localStorage.getItem('cn_notif_prefs')
      return stored
        ? JSON.parse(stored)
        : { pushEnabled: true, emailAlerts: true, smsAlerts: false, incidentUpdates: true, dispatchAlerts: true }
    } catch {
      return { pushEnabled: true, emailAlerts: true, smsAlerts: false, incidentUpdates: true, dispatchAlerts: true }
    }
  })

  /* ─── App preferences ─── */
  const [appPrefs, setAppPrefs] = useState(() => {
    try {
      const stored = localStorage.getItem('cn_app_prefs')
      return stored
        ? JSON.parse(stored)
        : { language: 'en', mapDefault: 'satellite', refreshRate: '10', soundAlerts: true, autoDispatch: false }
    } catch {
      return { language: 'en', mapDefault: 'satellite', refreshRate: '10', soundAlerts: true, autoDispatch: false }
    }
  })
  const [prefsSaved, setPrefsSaved] = useState(false)

  /* ─── Security ─── */
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' })
  const [pwMsg, setPwMsg] = useState(null)
  const [activeTab, setActiveTab] = useState('profile')

  /* persist notification prefs */
  useEffect(() => {
    localStorage.setItem('cn_notif_prefs', JSON.stringify(notifications))
  }, [notifications])

  const handleProfileSave = (e) => {
    e.preventDefault()
    // In a real app this would call an API. For now persist locally.
    localStorage.setItem('cn_profile_override', JSON.stringify(profile))
    setProfileSaved(true)
    setTimeout(() => setProfileSaved(false), 2500)
  }

  const handlePrefsSave = (e) => {
    e.preventDefault()
    localStorage.setItem('cn_app_prefs', JSON.stringify(appPrefs))
    setPrefsSaved(true)
    setTimeout(() => setPrefsSaved(false), 2500)
  }

  const handlePasswordChange = (e) => {
    e.preventDefault()
    if (!pwForm.current) { setPwMsg({ type: 'error', text: 'Enter your current password.' }); return }
    if (pwForm.newPw.length < 6) { setPwMsg({ type: 'error', text: 'New password must be at least 6 characters.' }); return }
    if (pwForm.newPw !== pwForm.confirm) { setPwMsg({ type: 'error', text: 'Passwords do not match.' }); return }
    // Simulated success (real app would POST to backend)
    setPwMsg({ type: 'success', text: 'Password updated successfully!' })
    setPwForm({ current: '', newPw: '', confirm: '' })
    setTimeout(() => setPwMsg(null), 3000)
  }

  const toggle = (key) => setNotifications((p) => ({ ...p, [key]: !p[key] }))

  const TABS = [
    { id: 'profile', label: 'Profile', icon: '👤' },
    { id: 'notifications', label: 'Notifications', icon: '🔔' },
    { id: 'preferences', label: 'Preferences', icon: '🎛️' },
    { id: 'security', label: 'Security', icon: '🔒' },
  ]

  const roleLabels = { citizen: 'Citizen', authority: 'Authority', paramedic: 'Paramedic', hospital: 'Hospital', admin: 'Admin' }

  return (
    <div className="settings-page">
      {/* Header */}
      <div className="settings-header">
        <div className="settings-header-icon">⚙️</div>
        <div>
          <h1>Settings</h1>
          <p>Manage your account, notifications and application preferences</p>
        </div>
      </div>

      <div className="settings-layout">
        {/* Sidebar Tabs */}
        <nav className="settings-tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`settings-tab-btn${activeTab === t.id ? ' active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>

        {/* Panel */}
        <div className="settings-panel">

          {/* ── PROFILE ── */}
          {activeTab === 'profile' && (
            <form className="settings-section" onSubmit={handleProfileSave}>
              <h2>Profile Information</h2>
              <p className="settings-section-desc">Update your personal details shown across the platform.</p>

              <div className="settings-avatar-row">
                <div className="settings-avatar">
                  {(profile.name || profile.email || 'U').substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="settings-role-badge">{roleLabels[profile.role] || profile.role}</div>
                  <span className="settings-avatar-hint">Avatar generated from your initials</span>
                </div>
              </div>

              <div className="settings-form-grid">
                <div className="settings-field">
                  <label>Full Name</label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Your full name"
                  />
                </div>
                <div className="settings-field">
                  <label>Email Address</label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@example.com"
                  />
                </div>
                <div className="settings-field">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    value={profile.phone}
                    onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
                <div className="settings-field">
                  <label>Role</label>
                  <input type="text" value={roleLabels[profile.role] || profile.role} readOnly className="settings-input-readonly" />
                </div>
              </div>

              <div className="settings-actions">
                <button type="submit" className="settings-btn-primary">Save Profile</button>
                {profileSaved && <span className="settings-saved-msg">✅ Saved successfully!</span>}
              </div>
            </form>
          )}

          {/* ── NOTIFICATIONS ── */}
          {activeTab === 'notifications' && (
            <div className="settings-section">
              <h2>Notification Preferences</h2>
              <p className="settings-section-desc">Choose how and when you receive alerts from CrisisNexus.</p>

              <div className="settings-toggles">
                {[
                  { key: 'pushEnabled', label: 'Push Notifications', desc: 'Browser push alerts for critical events', icon: '📲' },
                  { key: 'emailAlerts', label: 'Email Alerts', desc: 'Receive incident summaries via email', icon: '📧' },
                  { key: 'smsAlerts', label: 'SMS Alerts', desc: 'Text messages for highest-priority incidents', icon: '💬' },
                  { key: 'incidentUpdates', label: 'Incident Status Updates', desc: 'Get notified when your reported incidents change status', icon: '🚨' },
                  { key: 'dispatchAlerts', label: 'Dispatch Alerts', desc: 'Real-time alerts when ambulances are dispatched', icon: '🚑' },
                ].map(({ key, label, desc, icon }) => (
                  <div key={key} className={`settings-toggle-row${notifications[key] ? ' enabled' : ''}`}>
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-icon">{icon}</span>
                      <div>
                        <div className="settings-toggle-label">{label}</div>
                        <div className="settings-toggle-desc">{desc}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`toggle-switch${notifications[key] ? ' on' : ''}`}
                      onClick={() => toggle(key)}
                      aria-label={`Toggle ${label}`}
                    >
                      <span className="toggle-knob" />
                    </button>
                  </div>
                ))}
              </div>
              <p className="settings-auto-save">Changes are saved automatically.</p>
            </div>
          )}

          {/* ── PREFERENCES ── */}
          {activeTab === 'preferences' && (
            <form className="settings-section" onSubmit={handlePrefsSave}>
              <h2>App Preferences</h2>
              <p className="settings-section-desc">Customise how CrisisNexus behaves for you.</p>

              <div className="settings-form-grid">
                <div className="settings-field">
                  <label>Language</label>
                  <select value={appPrefs.language} onChange={(e) => setAppPrefs((p) => ({ ...p, language: e.target.value }))}>
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="hi">Hindi</option>
                  </select>
                </div>
                <div className="settings-field">
                  <label>Default Map View</label>
                  <select value={appPrefs.mapDefault} onChange={(e) => setAppPrefs((p) => ({ ...p, mapDefault: e.target.value }))}>
                    <option value="satellite">Satellite</option>
                    <option value="street">Street Map</option>
                    <option value="terrain">Terrain</option>
                  </select>
                </div>
                <div className="settings-field">
                  <label>Data Refresh Rate (seconds)</label>
                  <select value={appPrefs.refreshRate} onChange={(e) => setAppPrefs((p) => ({ ...p, refreshRate: e.target.value }))}>
                    <option value="5">5 seconds</option>
                    <option value="10">10 seconds</option>
                    <option value="30">30 seconds</option>
                    <option value="60">1 minute</option>
                  </select>
                </div>
              </div>

              <div className="settings-toggles" style={{ marginTop: 24 }}>
                {[
                  { key: 'soundAlerts', label: 'Sound Alerts', desc: 'Play audio cues for critical incidents', icon: '🔊' },
                  { key: 'autoDispatch', label: 'Auto-dispatch Suggestions', desc: 'Show automated dispatch recommendations (Authority only)', icon: '⚡' },
                ].map(({ key, label, desc, icon }) => (
                  <div key={key} className={`settings-toggle-row${appPrefs[key] ? ' enabled' : ''}`}>
                    <div className="settings-toggle-info">
                      <span className="settings-toggle-icon">{icon}</span>
                      <div>
                        <div className="settings-toggle-label">{label}</div>
                        <div className="settings-toggle-desc">{desc}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`toggle-switch${appPrefs[key] ? ' on' : ''}`}
                      onClick={() => setAppPrefs((p) => ({ ...p, [key]: !p[key] }))}
                    >
                      <span className="toggle-knob" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="settings-actions">
                <button type="submit" className="settings-btn-primary">Save Preferences</button>
                {prefsSaved && <span className="settings-saved-msg">✅ Saved successfully!</span>}
              </div>
            </form>
          )}

          {/* ── SECURITY ── */}
          {activeTab === 'security' && (
            <div className="settings-section">
              <h2>Security</h2>
              <p className="settings-section-desc">Keep your account safe by updating your credentials regularly.</p>

              <form className="settings-pw-form" onSubmit={handlePasswordChange}>
                <div className="settings-field">
                  <label>Current Password</label>
                  <input
                    type="password"
                    value={pwForm.current}
                    onChange={(e) => setPwForm((p) => ({ ...p, current: e.target.value }))}
                    placeholder="Enter current password"
                  />
                </div>
                <div className="settings-field">
                  <label>New Password</label>
                  <input
                    type="password"
                    value={pwForm.newPw}
                    onChange={(e) => setPwForm((p) => ({ ...p, newPw: e.target.value }))}
                    placeholder="Minimum 6 characters"
                  />
                </div>
                <div className="settings-field">
                  <label>Confirm New Password</label>
                  <input
                    type="password"
                    value={pwForm.confirm}
                    onChange={(e) => setPwForm((p) => ({ ...p, confirm: e.target.value }))}
                    placeholder="Repeat new password"
                  />
                </div>

                {pwMsg && (
                  <div className={`settings-msg ${pwMsg.type}`}>{pwMsg.text}</div>
                )}

                <div className="settings-actions">
                  <button type="submit" className="settings-btn-primary">Update Password</button>
                </div>
              </form>

              <div className="settings-security-info">
                <div className="security-info-item">
                  <span className="security-info-icon">🛡️</span>
                  <div>
                    <div className="security-info-title">Two-Factor Authentication</div>
                    <div className="security-info-desc">Enhance your account security with 2FA (coming soon)</div>
                  </div>
                  <span className="settings-badge-coming">Soon</span>
                </div>
                <div className="security-info-item">
                  <span className="security-info-icon">📋</span>
                  <div>
                    <div className="security-info-title">Login Activity</div>
                    <div className="security-info-desc">Last login: {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
