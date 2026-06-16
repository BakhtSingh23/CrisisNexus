import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Button from '../components/Button'
import ThemeToggle from '../components/ThemeToggle'
import './Register.css'

function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState('citizen')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [localError, setLocalError] = useState('')
  const { register, isAuthenticated, user } = useAuth()
  const navigate = useNavigate()

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      const dashboards = {
        citizen: '/citizen-dashboard',
        authority: '/authority-dashboard',
        paramedic: '/paramedic-dashboard',
        hospital: '/hospital-dashboard'
      }
      navigate(dashboards[user.role] || '/')
    }
  }, [isAuthenticated, user, navigate])

  const validateForm = () => {
    const newErrors = {}

    if (!name || name.trim().length < 2) {
      newErrors.name = 'Full name is required (at least 2 characters)'
    }

    if (!email) newErrors.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Invalid email format'
    }

    if (!password) newErrors.password = 'Password is required'
    else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters'
    }

    if (!confirmPassword) newErrors.confirmPassword = 'Please confirm password'
    else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLocalError('')

    if (!validateForm()) {
      return
    }

    setLoading(true)

    const result = await register(name.trim(), email, password, role)

    if (result.success) {
      const dashboards = {
        citizen: '/citizen-dashboard',
        authority: '/authority-dashboard',
        paramedic: '/paramedic-dashboard',
        hospital: '/hospital-dashboard'
      }
      navigate(dashboards[result.user.role] || '/')
    } else {
      setLocalError(result.error || 'Registration failed. Please try again.')
    }

    setLoading(false)
  }

  return (
    <div className="register-page">
      {/* Theme toggle */}
      <div className="login-theme-toggle">
        <ThemeToggle />
      </div>

      <div className="register-container">
        <h1>🚨 CrisisNexus</h1>
        <p className="subtitle">Create Your Account</p>

        <form onSubmit={handleSubmit} className="register-form">
          {localError && (
            <div className="error-message">
              <span>⚠️ {localError}</span>
            </div>
          )}

          <div className="form-group">            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="John Doe"
              disabled={loading}
              autoComplete="name"
            />
            {errors.name && (
              <span className="field-error">{errors.name}</span>
            )}
          </div>

          <div className="form-group">            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              disabled={loading}
              autoComplete="email"
            />
            {errors.email && (
              <span className="field-error">{errors.email}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={loading}
              autoComplete="new-password"
            />
            {errors.password && (
              <span className="field-error">{errors.password}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              disabled={loading}
              autoComplete="new-password"
            />
            {errors.confirmPassword && (
              <span className="field-error">{errors.confirmPassword}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="role">Select Your Role</label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={loading}
            >
              <option value="citizen">Citizen (Report Emergencies)</option>
              <option value="authority">Authority (Emergency Coordinator)</option>
              <option value="paramedic">Paramedic (Ambulance Driver)</option>
              <option value="hospital">Hospital (Medical Facility)</option>
            </select>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="large"
            disabled={loading}
            className="register-button"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <div className="login-link">
          <p>Already have an account? <Link to="/login">Login here</Link></p>
        </div>

        <div className="role-info">
          <p className="role-info-title">Role Descriptions:</p>
          <ul className="role-list">
            <li><strong>Citizen:</strong> Report emergencies and monitor response</li>
            <li><strong>Authority:</strong> Coordinate emergency response operations</li>
            <li><strong>Paramedic:</strong> Respond to emergencies in ambulances</li>
            <li><strong>Hospital:</strong> Manage hospital capacity and resources</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

export default Register
