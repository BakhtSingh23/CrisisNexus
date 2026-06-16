/**
 * ================================================
 * CENTRALIZED API CLIENT SERVICE
 * ================================================
 * 
 * Core HTTP client for all backend API communications
 * Features:
 *  - Automatic JWT token attachment
 *  - Consistent error handling
 *  - Request/response logging
 *  - Retry logic for failed requests
 *  - CORS and timeout configuration
 *  - Global error callbacks
 */

import axios from 'axios'

// ================================================
// CONFIGURATION
// ================================================

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1'
const REQUEST_TIMEOUT = 10000 // 10 seconds
const RETRY_ATTEMPTS = 3
const RETRY_DELAY = 1000 // 1 second

// Error callback registry
let errorCallbacks = []

// ================================================
// API CLIENT INSTANCE
// ================================================

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT,
  headers: {
    'Content-Type': 'application/json'
  }
})

// ================================================
// REQUEST INTERCEPTOR
// ================================================

/**
 * Add authentication token to all requests
 * Retrieves token from localStorage and attaches as Bearer token
 */
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken')
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    // Log request in development
    if (import.meta.env.DEV) {
      console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`, {
        data: config.data,
        params: config.params
      })
    }
    
    return config
  },
  (error) => {
    console.error('[API] Request error:', error)
    return Promise.reject(error)
  }
)

// ================================================
// RESPONSE INTERCEPTOR
// ================================================

/**
 * Handle responses and errors consistently
 * - Logs successful responses
 * - Handles authentication failures
 * - Formats error messages
 * - Triggers global error callbacks
 */
apiClient.interceptors.response.use(
  (response) => {
    // Log successful response
    if (import.meta.env.DEV) {
      console.log(`[API] Response ${response.status}:`, response.data)
    }
    
    return response
  },
  (error) => {
    // Handle different error scenarios
    const errorData = {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      data: error.response?.data,
      url: error.config?.url,
      method: error.config?.method?.toUpperCase()
    }
    
    // Log error
    console.error('[API] Error:', errorData)
    
    // Handle 401 Unauthorized - token expired or invalid
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken')
      localStorage.removeItem('userData')
      window.location.href = '/login'
      return Promise.reject({
        ...errorData,
        type: 'UNAUTHORIZED',
        userMessage: 'Your session has expired. Please log in again.'
      })
    }
    
    // Handle 403 Forbidden - insufficient permissions
    if (error.response?.status === 403) {
      return Promise.reject({
        ...errorData,
        type: 'FORBIDDEN',
        userMessage: 'You do not have permission to perform this action.'
      })
    }
    
    // Handle 404 Not Found
    if (error.response?.status === 404) {
      return Promise.reject({
        ...errorData,
        type: 'NOT_FOUND',
        userMessage: 'The requested resource was not found.'
      })
    }
    
    // Handle 422 Validation Error
    if (error.response?.status === 422) {
      return Promise.reject({
        ...errorData,
        type: 'VALIDATION_ERROR',
        userMessage: error.response?.data?.message || 'Please check your input and try again.',
        validationErrors: error.response?.data?.errors
      })
    }
    
    // Handle 500 Server Error
    if (error.response?.status >= 500) {
      return Promise.reject({
        ...errorData,
        type: 'SERVER_ERROR',
        userMessage: 'An error occurred on the server. Please try again later.'
      })
    }
    
    // Handle network errors
    if (!error.response) {
      return Promise.reject({
        ...errorData,
        type: 'NETWORK_ERROR',
        userMessage: 'Network error. Please check your connection.'
      })
    }
    
    // Generic error
    return Promise.reject({
      ...errorData,
      type: 'UNKNOWN_ERROR',
      userMessage: error.response?.data?.message || 'An error occurred. Please try again.'
    })
  }
)

// ================================================
// ERROR CALLBACK MANAGEMENT
// ================================================

/**
 * Register a global error callback
 * Called whenever an API error occurs
 * Useful for showing toast notifications or logging errors
 */
export const registerErrorCallback = (callback) => {
  if (typeof callback === 'function') {
    errorCallbacks.push(callback)
    return () => {
      errorCallbacks = errorCallbacks.filter(cb => cb !== callback)
    }
  }
}

/**
 * Trigger all registered error callbacks
 */
const triggerErrorCallbacks = (error) => {
  errorCallbacks.forEach(callback => {
    try {
      callback(error)
    } catch (err) {
      console.error('Error in error callback:', err)
    }
  })
}

// ================================================
// RETRY LOGIC
// ================================================

/**
 * Make request with retry logic
 * Automatically retries on network errors or 5xx server errors
 */
const makeRequestWithRetry = async (config, attempt = 1) => {
  try {
    return await apiClient.request(config)
  } catch (error) {
    if (
      attempt < RETRY_ATTEMPTS &&
      (!error.response || error.response.status >= 500)
    ) {
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * attempt))
      return makeRequestWithRetry(config, attempt + 1)
    }
    
    // Trigger error callbacks
    triggerErrorCallbacks(error)
    
    throw error
  }
}

// ================================================
// PUBLIC API METHODS
// ================================================

/**
 * GET request
 */
export const apiGet = async (url, config = {}) => {
  return makeRequestWithRetry({ ...config, method: 'GET', url })
}

/**
 * POST request
 */
export const apiPost = async (url, data = {}, config = {}) => {
  return makeRequestWithRetry({ ...config, method: 'POST', url, data })
}

/**
 * PUT request
 */
export const apiPut = async (url, data = {}, config = {}) => {
  return makeRequestWithRetry({ ...config, method: 'PUT', url, data })
}

/**
 * PATCH request
 */
export const apiPatch = async (url, data = {}, config = {}) => {
  return makeRequestWithRetry({ ...config, method: 'PATCH', url, data })
}

/**
 * DELETE request
 */
export const apiDelete = async (url, config = {}) => {
  return makeRequestWithRetry({ ...config, method: 'DELETE', url })
}

/**
 * Upload file(s)
 * Handles FormData for multipart uploads
 */
export const apiUpload = async (url, formData, config = {}) => {
  return makeRequestWithRetry({
    ...config,
    method: 'POST',
    url,
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

// ================================================
// BATCH OPERATIONS
// ================================================

/**
 * Execute multiple requests in parallel
 * Returns all results or rejects if any fails
 */
export const apiParallel = async (requests) => {
  return Promise.all(requests)
}

/**
 * Execute multiple requests but return results for successful ones only
 * Useful when some requests might fail
 */
export const apiParallelAllSettled = async (requests) => {
  return Promise.allSettled(requests)
}

// ================================================
// HELPER FUNCTIONS
// ================================================

/**
 * Clear authentication and redirect to login
 */
export const clearAuth = () => {
  localStorage.removeItem('authToken')
  localStorage.removeItem('userData')
  window.location.href = '/login'
}

/**
 * Get current auth token
 */
export const getAuthToken = () => {
  return localStorage.getItem('authToken')
}

/**
 * Set auth token (typically called after login)
 */
export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('authToken', token)
  } else {
    localStorage.removeItem('authToken')
  }
}

/**
 * Check if user is authenticated
 */
export const isAuthenticated = () => {
  return !!localStorage.getItem('authToken')
}

export default apiClient
