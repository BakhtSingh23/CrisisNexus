/**
 * Error handler utility
 */
export const handleApiError = (error) => {
  if (error.response) {
    // Server responded with error status
    return {
      status: error.response.status,
      message: error.response.data?.message || 'An error occurred',
      data: error.response.data
    }
  } else if (error.request) {
    // Request made but no response
    return {
      status: 0,
      message: 'No response from server',
      data: null
    }
  } else {
    // Error in request setup
    return {
      status: 0,
      message: error.message || 'An error occurred',
      data: null
    }
  }
}

/**
 * Retry logic with exponential backoff
 */
export const retryWithBackoff = async (fn, maxRetries = 3, delay = 1000) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn()
    } catch (error) {
      if (i === maxRetries - 1) throw error
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)))
    }
  }
}

/**
 * Check if error is network error
 */
export const isNetworkError = (error) => {
  return !error.response && error.request
}

/**
 * Check if error is auth error
 */
export const isAuthError = (error) => {
  return error.response?.status === 401
}

/**
 * Check if error is not found
 */
export const isNotFoundError = (error) => {
  return error.response?.status === 404
}
