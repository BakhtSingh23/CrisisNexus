import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getDefaultDashboard } from '../config/routes'
import LoadingSpinner from '../components/LoadingSpinner'
import { useCountUp } from '../hooks/useCountUp'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import './Dashboard.css'

const chartData = [
  { month: 'Jan', incidents: 42, dispatches: 31, resolved: 28 },
  { month: 'Feb', incidents: 68, dispatches: 55, resolved: 52 },
  { month: 'Mar', incidents: 55, dispatches: 44, resolved: 40 },
  { month: 'Apr', incidents: 80, dispatches: 70, resolved: 64 },
  { month: 'May', incidents: 62, dispatches: 51, resolved: 48 },
  { month: 'Jun', incidents: 45, dispatches: 39, resolved: 36 },
  { month: 'Jul', incidents: 75, dispatches: 60, resolved: 58 },
  { month: 'Aug', incidents: 90, dispatches: 78, resolved: 72 },
  { month: 'Sep', incidents: 58, dispatches: 50, resolved: 46 },
  { month: 'Oct', incidents: 85, dispatches: 73, resolved: 68 },
  { month: 'Nov', incidents: 72, dispatches: 62, resolved: 60 },
]

const historyItems = [
  { icon: '🏠', label: 'Structure Fire', date: 'Feb 23, 2026', amount: '+2 units', color: 'red' },
  { icon: '🏥', label: 'Medical Emergency', date: 'Feb 23, 2026', amount: '+1 unit', color: 'green' },
  { icon: '🚗', label: 'Road Accident', date: 'Feb 23, 2026', amount: '+3 units', color: 'yellow' },
  { icon: '🏦', label: 'Resolved: INC-039', date: 'Feb 23, 2026', amount: '–', color: 'green' },
  { icon: '🏠', label: 'INC-040 Dispatched', date: 'Feb 23, 2026', amount: '+1 unit', color: 'red' },
]

const upcomingItems = [
  { icon: '🏦', label: 'Shift Handover', date: 'Feb 24, 2026', amount: '08:00', color: 'green' },
  { icon: '🏠', label: 'Fleet Inspection', date: 'Feb 24, 2026', amount: '10:00', color: 'red' },
  { icon: '🏦', label: 'Hospital Drill', date: 'Feb 25, 2026', amount: '14:00', color: 'green' },
  { icon: '🏥', label: 'Health Briefing', date: 'Feb 26, 2026', amount: '09:30', color: 'green' },
  { icon: '🏦', label: 'System Maintenance', date: 'Feb 28, 2026', amount: '00:00', color: 'yellow' },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  )
}

function Dashboard() {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    activeIncidents: 0,
    availableAmbulances: 0,
    totalHospitals: 0,
    activeDispatches: 0,
  })

  useEffect(() => {
    if (isAuthenticated && user?.role) {
      const defaultDash = getDefaultDashboard(user.role)
      if (defaultDash !== '/') {
        navigate(defaultDash)
        return
      }
    }
    setTimeout(() => {
      setStats({ activeIncidents: 12, availableAmbulances: 8, totalHospitals: 15, activeDispatches: 5 })
      setLoading(false)
    }, 800)
  }, [isAuthenticated, user, navigate])

  const animIncidents   = useCountUp(stats.activeIncidents, 1200, 100)
  const animAmbulances  = useCountUp(stats.availableAmbulances, 1200, 250)
  const animHospitals   = useCountUp(stats.totalHospitals, 1200, 400)
  const animDispatches  = useCountUp(stats.activeDispatches, 1200, 550)

  if (loading) return <LoadingSpinner />

  return (
    <div className="dash-page">
      {/* ===== LEFT: main content ===== */}
      <div className="dash-main">
        <div className="dash-title-row">
          <div>
            <h1 className="dash-title">Dashboard</h1>
            <p className="dash-subtitle">Your Emergency Operations Dashboard</p>
          </div>
        </div>

        {/* Stat cards */}
        <div className="stat-cards-row">
          <div className="stat-card">
            <div className="stat-card-header">
              <span className="stat-card-icon" style={{ background: 'rgba(0,210,106,0.15)' }}>💵</span>
              <button className="stat-card-dots">⋮</button>
            </div>
            <div className="stat-card-value" style={{ color: 'var(--text-primary)' }}>{animIncidents * 4731}</div>
            <div className="stat-card-label">Total Incidents</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <span className="stat-card-icon" style={{ background: 'rgba(79,195,247,0.15)' }}>🏦</span>
              <button className="stat-card-dots">⋮</button>
            </div>
            <div className="stat-card-value" style={{ color: 'var(--green)' }}>{animAmbulances * 265}</div>
            <div className="stat-card-label">Dispatched Today</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <span className="stat-card-icon" style={{ background: 'rgba(255,77,109,0.15)' }}>💰</span>
              <button className="stat-card-dots">⋮</button>
            </div>
            <div className="stat-card-value" style={{ color: 'var(--red)' }}>{animIncidents}</div>
            <div className="stat-card-label">Active Incidents</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <span className="stat-card-icon" style={{ background: 'rgba(255,209,102,0.15)' }}>⏰</span>
              <button className="stat-card-dots">⋮</button>
            </div>
            <div className="stat-card-value" style={{ color: 'var(--yellow)' }}>{animDispatches}</div>
            <div className="stat-card-label">Active Dispatches</div>
          </div>
        </div>

        {/* Area Chart */}
        <div className="chart-card">
          <div className="chart-card-header">
            <h2 className="chart-title">Response Activity</h2>
            <div className="chart-legend">
              <span className="chart-legend-item" style={{ color: '#f472b6' }}>⬤ Incidents</span>
              <span className="chart-legend-item" style={{ color: 'var(--yellow)' }}>⬤ Dispatches</span>
              <span className="chart-legend-item" style={{ color: 'var(--green)' }}>⬤ Resolved</span>
            </div>
            <span className="chart-range-tag">Last 12 Months</span>
          </div>

          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colIncidents" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#f472b6" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#f472b6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colDispatches" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#ffd166" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#ffd166" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colResolved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#00d26a" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#00d26a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#262940" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#555870', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#555870', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="incidents"  stroke="#f472b6" strokeWidth={2} fill="url(#colIncidents)"  dot={false} name="Incidents" />
              <Area type="monotone" dataKey="dispatches" stroke="#ffd166" strokeWidth={2} fill="url(#colDispatches)" dot={false} name="Dispatches" />
              <Area type="monotone" dataKey="resolved"   stroke="#00d26a" strokeWidth={2} fill="url(#colResolved)"   dot={false} name="Resolved" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ===== RIGHT: history panel ===== */}
      <div className="dash-right">
        {/* History */}
        <div className="panel-card">
          <h3 className="panel-title">History</h3>
          <ul className="panel-list">
            {historyItems.map((item, i) => (
              <li key={i} className="panel-item">
                <div className={`panel-item-icon bg-${item.color}`}>{item.icon}</div>
                <div className="panel-item-info">
                  <span className="panel-item-label">{item.label}</span>
                  <span className="panel-item-date">{item.date}</span>
                </div>
                <span className={`panel-item-amount ${item.color}`}>{item.amount}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Upcoming */}
        <div className="panel-card">
          <h3 className="panel-title">Upcoming</h3>
          <ul className="panel-list">
            {upcomingItems.map((item, i) => (
              <li key={i} className="panel-item">
                <div className={`panel-item-icon bg-${item.color}`}>{item.icon}</div>
                <div className="panel-item-info">
                  <span className="panel-item-label">{item.label}</span>
                  <span className="panel-item-date">{item.date}</span>
                </div>
                <span className={`panel-item-amount ${item.color}`}>{item.amount}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

export default Dashboard

