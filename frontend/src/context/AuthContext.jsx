import { createContext, useContext, useState, useEffect } from 'react'
import authService from '../services/authService'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // Initialize auth on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('authToken')
      const storedUser = localStorage.getItem('userData')

      // Handle malformed localStorage entries gracefully to avoid crashing render
      try {
        if (storedToken && storedUser) {
          setToken(storedToken)
          setUser(JSON.parse(storedUser))
          setIsAuthenticated(true)
        }
      } catch (err) {
        console.warn('AuthContext: clearing invalid cached user data', err)
        localStorage.removeItem('authToken')
        localStorage.removeItem('userData')
      }

      setLoading(false)
    }

    initAuth()
  }, [])

  const loginUser = async (email, password) => {
    setLoading(true)
    setError(null)

    try {
      // Try to use backend first
      const response = await authService.login(email, password)

      if (response && response.token) {
        const userData = response.user || { email, role: 'citizen' }
        setToken(response.token)
        setUser(userData)
        setIsAuthenticated(true)

        localStorage.setItem('authToken', response.token)
        localStorage.setItem('userData', JSON.stringify(userData))

        console.log('[Auth] Real backend login successful')
        return { success: true, user: userData }
      }

      throw new Error('Invalid credentials or backend unavailable')
    } catch (err) {
      console.error('[Auth] Login error:', err.message, err)
      
      // Check if it's a network error (backend unreachable)
      const isNetworkError = err.message?.includes('Network') || 
                             err.message?.includes('ECONNREFUSED') || 
                             err.message?.includes('timeout') ||
                             err.message?.includes('ERR_NETWORK')
      
      if (isNetworkError) {
        console.log('[Auth] Backend unreachable, using demo mode for testing')
        
        // Only enable demo mode if credentials look reasonable
        if (email && password && password.length >= 6) {
          const demoUser = {
            id: Math.random().toString(36).substr(2, 9),
            email,
            role: 'citizen',
            name: email.split('@')[0]
          }
          const demoToken = 'demo_token_' + Date.now()

          setUser(demoUser)
          setToken(demoToken)
          setIsAuthenticated(true)

          localStorage.setItem('authToken', demoToken)
          localStorage.setItem('userData', JSON.stringify(demoUser))

          console.log('[Auth] Using demo token (backend unavailable)')
          return { success: true, user: demoUser, isDemo: true }
        }
      }
      
      // Backend is reachable but credentials are wrong or other error
      const errorMsg = err.message || 'Invalid email or password. Please register first or check your credentials.'
      setError(errorMsg)
      return { success: false, error: errorMsg }
    } finally {
      setLoading(false)
    }
  }

  const registerUser = async (name, email, password, role = 'citizen') => {
    setLoading(true)
    setError(null)

    try {
      // Try backend registration
      const response = await authService.register(name, email, password, role)

      if (response && response.token) {
        const userData = response.user || { name, email, role }
        setToken(response.token)
        setUser(userData)
        setIsAuthenticated(true)

        localStorage.setItem('authToken', response.token)
        localStorage.setItem('userData', JSON.stringify(userData))

        return { success: true, user: userData }
      }

      throw new Error('Registration failed or backend unavailable')
    } catch (err) {
      console.error('[Auth] Registration error:', err.message)
      
      // Check if backend is unreachable (network error)
      if (err.message.includes('Network') || err.message.includes('ECONNREFUSED') || err.message.includes('ERR_NETWORK')) {
        console.log('[Auth] Backend unreachable, using demo mode for testing')
        
        // Only enable demo mode if inputs look reasonable
        if (name && email && password && password.length >= 8) {
          const demoUser = {
            id: Math.random().toString(36).substr(2, 9),
            name,
            email,
            role,
          }
          const demoToken = 'demo_token_' + Date.now()

          setUser(demoUser)
          setToken(demoToken)
          setIsAuthenticated(true)

          localStorage.setItem('authToken', demoToken)
          localStorage.setItem('userData', JSON.stringify(demoUser))

          console.log('[Auth] Using demo token (backend unavailable)')
          return { success: true, user: demoUser, isDemo: true }
        }
      }
      
      // Backend is reachable but validation failed - return the real error message
      const errorMsg = err.message || 'Registration failed. Please check your inputs.'
      setError(errorMsg)
      return { success: false, error: errorMsg }
    } finally {
      setLoading(false)
    }
  }

  const logoutUser = () => {
    setUser(null)
    setToken(null)
    setIsAuthenticated(false)
    setError(null)
    localStorage.removeItem('authToken')
    localStorage.removeItem('userData')
  }

  const clearError = () => {
    setError(null)
  }

  const value = {
    user,
    token,
    loading,
    error,
    isAuthenticated,
    login: loginUser,
    register: registerUser,
    logout: logoutUser,
    clearError
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
