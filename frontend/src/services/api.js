import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
})

// Add request interceptor to include auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const errorMessage = error.response?.data?.message || ''
    
    console.log('[API] Error Response:', { status, errorMessage, url: error.config?.url })
    
    // ONLY logout if response is 401 AND message explicitly says invalid/expired token
    // Do NOT logout on other 401 errors (which might be validation issues)
    if (status === 401 && errorMessage && 
        (errorMessage.toLowerCase().includes('invalid') || 
         errorMessage.toLowerCase().includes('expired'))) {
      console.warn('[API] Token is invalid/expired, logging out')
      localStorage.removeItem('authToken')
      localStorage.removeItem('userData')
      // Redirect to login
      setTimeout(() => {
        window.location.href = '/login'
      }, 100)
    }
    
    return Promise.reject(error)
  }
)

export default api
