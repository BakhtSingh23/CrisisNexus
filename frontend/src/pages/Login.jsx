import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import Button from '../components/Button'
import ThemeToggle from '../components/ThemeToggle'
import './Login.css'

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('citizen')
  const [loading, setLoading] = useState(false)
  const [localError, setLocalError] = useState('')
  const { login, isAuthenticated, user } = useAuth()
  const { addNotification } = useNotification()
  const navigate = useNavigate()

  // Redirect to dashboard if already authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      redirectToDashboard(user.role)
    }
  }, [isAuthenticated, user])

  const redirectToDashboard = (userRole) => {
    const dashboards = {
      citizen: '/citizen-dashboard',
      authority: '/authority-dashboard',
      paramedic: '/paramedic-dashboard',
      hospital: '/hospital-dashboard'
    }
    navigate(dashboards[userRole] || '/')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalError('')
    setLoading(true)

    if (!email || !password) {
      setLocalError('Email and password are required')
      setLoading(false)
      return
    }

    try {
      const result = await login(email, password)

      if (result.success) {
        addNotification('Login successful!', 'success')
        redirectToDashboard(result.user.role || role)
      } else {
        setLocalError(result.error || 'Login failed. Please try again.')
      }
    } catch (error) {
      console.error('Login error:', error)
      setLocalError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      {/* Theme toggle */}
      <div className="login-theme-toggle">
        <ThemeToggle />
      </div>

      {/* Floating background particles */}
      <div className="login-particles" aria-hidden="true">
        <span className="particle p1">🚑</span>
        <span className="particle p2">🏥</span>
        <span className="particle p3">🚨</span>
        <span className="particle p4">💊</span>
        <span className="particle p5">❤️</span>
        <span className="particle p6">📡</span>
        <span className="particle p7">🚒</span>
        <span className="particle p8">🩺</span>
      </div>

      <div className="login-container">
        <div className="login-logo-row">
          <span className="login-logo-icon">🚨</span>
          <div>
            <h1>CrisisNexus</h1>
            <p className="subtitle">Emergency Response System</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {localError && (
            <div className="error-message">
              <span>⚠️ {localError}</span>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
              disabled={loading}
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              disabled={loading}
              autoComplete="current-password"
            />
          </div>

          <div className="form-group">
            <label htmlFor="role">Role</label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={loading}
            >
              <option value="citizen">Citizen</option>
              <option value="authority">Authority</option>
              <option value="paramedic">Paramedic</option>
              <option value="hospital">Hospital</option>
            </select>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="large"
            disabled={loading}
            className="login-button"
          >
            {loading ? 'Logging in...' : 'Login'}
          </Button>

          <div className="form-divider">or</div>

          <Button
            type="button"
            variant="ghost"
            size="large"
            disabled={loading}
            onClick={() => navigate('/register')}
            className="register-button"
          >
            Create New Account
          </Button>
        </form>

        <div className="demo-section">
          <p className="demo-title">Test Credentials</p>
          <div className="demo-info">
            <p><strong>Email:</strong> testlogin@test.com</p>
            <p><strong>Password:</strong> test12345</p>
            <p className="demo-note">Or register a new account</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login
