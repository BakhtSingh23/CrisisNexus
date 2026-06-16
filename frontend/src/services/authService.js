import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 5000
})

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken')
      localStorage.removeItem('userData')
    }
    return Promise.reject(error)
  }
)

export const authService = {
  login: async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password })
      return response.data
    } catch (error) {
      console.error('Login error:', error)
      // Extract meaningful error message from various error formats
      const errorMessage = error.response?.data?.message || error.message || 'Login failed'
      const err = new Error(errorMessage)
      err.originalError = error
      throw err
    }
  },

  register: async (name, email, password, role) => {
    try {
      const response = await api.post('/auth/register', { name, email, password, role })
      return response.data
    } catch (error) {
      console.error('Register error:', error)
      // Extract meaningful error message from various error formats
      const errorMessage = error.response?.data?.message || error.message || 'Registration failed'
      const err = new Error(errorMessage)
      err.originalError = error
      throw err
    }
  },

  logout: () => {
    localStorage.removeItem('authToken')
    localStorage.removeItem('userData')
  },

  validateToken: async () => {
    try {
      const response = await api.get('/auth/validate')
      return response.data
    } catch (error) {
      console.error('Token validation error:', error.message)
      throw error
    }
  },

  refreshToken: async () => {
    try {
      const response = await api.post('/auth/refresh')
      return response.data
    } catch (error) {
      console.error('Refresh token error:', error.message)
      throw error
    }
  }
}

export default authService
