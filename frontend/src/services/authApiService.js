/**
 * ================================================
 * AUTH API SERVICE
 * ================================================
 * 
 * Service layer for authentication operations
 * Handles user login, registration, logout, and token management
 */

import { apiPost, apiGet, setAuthToken, clearAuth } from './apiClient'

// ================================================
// AUTH API FUNCTIONS
// ================================================

/**
 * User login
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Promise<Object>} User data and authentication token
 */
export const login = async (email, password) => {
  try {
    const response = await apiPost('/auth/login', { email, password })
    const { token, user } = response.data
    
    // Store token for future requests
    if (token) {
      setAuthToken(token)
    }
    
    return { token, user }
  } catch (error) {
    throw new Error(error.userMessage || 'Login failed')
  }
}

/**
 * User registration
 * @param {Object} userData - User registration data {email, password, name, role}
 * @returns {Promise<Object>} Created user and authentication token
 */
export const register = async (userData) => {
  try {
    const response = await apiPost('/auth/register', userData)
    const { token, user } = response.data
    
    // Store token for future requests
    if (token) {
      setAuthToken(token)
    }
    
    return { token, user }
  } catch (error) {
    throw new Error(error.userMessage || 'Registration failed')
  }
}

/**
 * Logout user
 * Clears local authentication state
 */
export const logout = () => {
  clearAuth()
}

/**
 * Get current user profile
 * @returns {Promise<Object>} Current user data
 */
export const getCurrentUser = async () => {
  try {
    const response = await apiGet('/auth/me')
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch user profile')
  }
}

/**
 * Refresh authentication token
 * @returns {Promise<Object>} New authentication token
 */
export const refreshToken = async () => {
  try {
    const response = await apiPost('/auth/refresh')
    const { token } = response.data
    
    if (token) {
      setAuthToken(token)
    }
    
    return token
  } catch (error) {
    // If refresh fails, clear auth and redirect to login
    clearAuth()
    throw new Error(error.userMessage || 'Token refresh failed')
  }
}

/**
 * Request password reset
 * @param {string} email - User email
 * @returns {Promise<void>}
 */
export const requestPasswordReset = async (email) => {
  try {
    await apiPost('/auth/request-password-reset', { email })
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to send password reset email')
  }
}

/**
 * Reset password with token
 * @param {string} token - Password reset token
 * @param {string} newPassword - New password
 * @returns {Promise<void>}
 */
export const resetPassword = async (token, newPassword) => {
  try {
    await apiPost('/auth/reset-password', { token, newPassword })
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to reset password')
  }
}

/**
 * Update user profile
 * @param {Object} userData - User data to update
 * @returns {Promise<Object>} Updated user
 */
export const updateProfile = async (userData) => {
  try {
    const response = await apiPost('/auth/update-profile', userData)
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to update profile')
  }
}

/**
 * Change password
 * @param {string} oldPassword - Current password
 * @param {string} newPassword - New password
 * @returns {Promise<void>}
 */
export const changePassword = async (oldPassword, newPassword) => {
  try {
    await apiPost('/auth/change-password', { oldPassword, newPassword })
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to change password')
  }
}

export default {
  login,
  register,
  logout,
  getCurrentUser,
  refreshToken,
  requestPasswordReset,
  resetPassword,
  updateProfile,
  changePassword
}
