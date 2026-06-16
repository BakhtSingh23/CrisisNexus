/**
 * ================================================
 * STATE MANAGEMENT UTILITIES
 * ================================================
 * 
 * Helper functions and utilities for state management
 */

/**
 * Format error for user display
 */
export function formatErrorMessage(error) {
  if (typeof error === 'string') {
    return error
  }
  
  if (error?.userMessage) {
    return error.userMessage
  }
  
  if (error?.message) {
    return error.message
  }
  
  if (error?.status === 401) {
    return 'Your session has expired. Please log in again.'
  }
  
  if (error?.status === 403) {
    return 'You do not have permission to perform this action.'
  }
  
  if (error?.status === 404) {
    return 'The requested resource was not found.'
  }
  
  if (error?.status === 500) {
    return 'An error occurred on the server. Please try again later.'
  }
  
  if (error?.status === 503) {
    return 'The service is temporarily unavailable. Please try again later.'
  }
  
  return 'An unexpected error occurred. Please try again.'
}

/**
 * Check if error is retryable
 */
export function isRetryableError(error) {
  if (!error) return false
  
  // Network errors are retryable
  if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    return true
  }
  
  // Timeout errors are retryable
  if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
    return true
  }
  
  // Server errors (5xx) are retryable
  if (error.status >= 500) {
    return true
  }
  
  // 429 Too Many Requests is retryable
  if (error.status === 429) {
    return true
  }
  
  // Explicit retryable flag
  if (error.retryable === true) {
    return true
  }
  
  return false
}

/**
 * Get retry delay with exponential backoff
 */
export function getRetryDelay(attempt, maxDelay = 10000) {
  // Exponential backoff: 1s, 2s, 4s, 8s, 16s...
  const baseDelay = Math.min(Math.pow(2, attempt - 1) * 1000, maxDelay)
  // Add jitter (0-20% random)
  const jitter = Math.random() * baseDelay * 0.2
  return baseDelay + jitter
}

/**
 * Create error object for consistent handling
 */
export function createError(message, options = {}) {
  return {
    message,
    userMessage: options.userMessage || message,
    status: options.status,
    code: options.code,
    type: options.type || 'error',
    retryable: options.retryable !== false,
    timestamp: Date.now(),
    ...options
  }
}

/**
 * Debounce function
 */
export function debounce(func, delay) {
  let timeoutId
  
  return function (...args) {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => func(...args), delay)
  }
}

/**
 * Throttle function
 */
export function throttle(func, limit) {
  let inThrottle
  
  return function (...args) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

/**
 * Retry operation with exponential backoff
 */
export async function retryOperation(
  operation,
  maxAttempts = 3,
  onAttempt = null
) {
  let lastError
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const result = await operation()
      return result
    } catch (error) {
      lastError = error
      
      if (attempt === maxAttempts) {
        break
      }
      
      if (!isRetryableError(error)) {
        throw error
      }
      
      const delay = getRetryDelay(attempt)
      
      if (onAttempt) {
        onAttempt({
          attempt,
          maxAttempts,
          error,
          nextRetryDelay: delay
        })
      }
      
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  
  throw lastError
}

/**
 * Cache result in localStorage
 */
export function cacheResult(key, data, ttl = 3600000) {
  const cached = {
    data,
    timestamp: Date.now(),
    ttl
  }
  
  try {
    localStorage.setItem(`cache:${key}`, JSON.stringify(cached))
  } catch (error) {
    console.warn('Failed to cache result:', error)
  }
}

/**
 * Get cached result
 */
export function getCachedResult(key) {
  try {
    const cached = localStorage.getItem(`cache:${key}`)
    if (!cached) return null
    
    const { data, timestamp, ttl } = JSON.parse(cached)
    
    // Check if cache is expired
    if (Date.now() - timestamp > ttl) {
      localStorage.removeItem(`cache:${key}`)
      return null
    }
    
    return data
  } catch (error) {
    console.warn('Failed to get cached result:', error)
    return null
  }
}

/**
 * Clear all cache
 */
export function clearCache() {
  try {
    const keys = Object.keys(localStorage)
    keys.forEach(key => {
      if (key.startsWith('cache:')) {
        localStorage.removeItem(key)
      }
    })
  } catch (error) {
    console.warn('Failed to clear cache:', error)
  }
}

/**
 * Batch API calls to reduce requests
 */
export class ApiBatcher {
  constructor(batchFn, delay = 100) {
    this.batchFn = batchFn
    this.delay = delay
    this.queue = []
    this.timer = null
    this.promise = null
  }
  
  add(item) {
    return new Promise((resolve, reject) => {
      this.queue.push({ item, resolve, reject })
      
      if (this.timer) {
        clearTimeout(this.timer)
      }
      
      this.timer = setTimeout(() => {
        this.flush()
      }, this.delay)
    })
  }
  
  async flush() {
    if (this.queue.length === 0) return
    
    const items = this.queue.splice(0)
    const values = items.map(item => item.item)
    
    try {
      const results = await this.batchFn(values)
      
      items.forEach((item, index) => {
        item.resolve(results[index])
      })
    } catch (error) {
      items.forEach(item => {
        item.reject(error)
      })
    }
  }
}

/**
 * Create action tracker for complex operations
 */
export class ActionTracker {
  constructor() {
    this.actions = {}
  }
  
  start(key, metadata = {}) {
    this.actions[key] = {
      startTime: Date.now(),
      metadata,
      status: 'in-progress'
    }
  }
  
  success(key, result = null) {
    if (this.actions[key]) {
      this.actions[key].status = 'success'
      this.actions[key].endTime = Date.now()
      this.actions[key].duration = this.actions[key].endTime - this.actions[key].startTime
      this.actions[key].result = result
    }
  }
  
  error(key, error) {
    if (this.actions[key]) {
      this.actions[key].status = 'error'
      this.actions[key].endTime = Date.now()
      this.actions[key].duration = this.actions[key].endTime - this.actions[key].startTime
      this.actions[key].error = error
    }
  }
  
  get(key) {
    return this.actions[key] || null
  }
  
  clear(key) {
    delete this.actions[key]
  }
  
  clearAll() {
    this.actions = {}
  }
}

/**
 * Create deferred promise
 */
export function createDeferred() {
  let resolve, reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  
  return { promise, resolve, reject }
}

/**
 * Wait for condition
 */
export function waitFor(condition, maxWait = 5000, interval = 100) {
  return new Promise((resolve, reject) => {
    const startTime = Date.now()
    
    const checkCondition = () => {
      if (condition()) {
        resolve()
        return
      }
      
      if (Date.now() - startTime > maxWait) {
        reject(new Error('Timeout waiting for condition'))
        return
      }
      
      setTimeout(checkCondition, interval)
    }
    
    checkCondition()
  })
}

/**
 * Safe JSON operations
 */
export function safeStringify(obj) {
  try {
    return JSON.stringify(obj)
  } catch (error) {
    console.warn('Failed to stringify object:', error)
    return String(obj)
  }
}

export function safeParse(json) {
  try {
    return JSON.parse(json)
  } catch (error) {
    console.warn('Failed to parse JSON:', error)
    return null
  }
}

/**
 * Deep equality check
 */
export function deepEqual(obj1, obj2) {
  if (obj1 === obj2) return true
  
  if (typeof obj1 !== 'object' || obj1 === null) {
    return false
  }
  
  if (typeof obj2 !== 'object' || obj2 === null) {
    return false
  }
  
  const keys1 = Object.keys(obj1)
  const keys2 = Object.keys(obj2)
  
  if (keys1.length !== keys2.length) {
    return false
  }
  
  for (const key of keys1) {
    if (!deepEqual(obj1[key], obj2[key])) {
      return false
    }
  }
  
  return true
}

/**
 * Generate unique ID
 */
export function generateId() {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Flatten nested errors
 */
export function flattenErrors(errors, prefix = '') {
  const flattened = {}
  
  for (const [key, value] of Object.entries(errors)) {
    const fullKey = prefix ? `${prefix}.${key}` : key
    
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(flattened, flattenErrors(value, fullKey))
    } else {
      flattened[fullKey] = value
    }
  }
  
  return flattened
}

export default {
  formatErrorMessage,
  isRetryableError,
  getRetryDelay,
  createError,
  debounce,
  throttle,
  retryOperation,
  cacheResult,
  getCachedResult,
  clearCache,
  ApiBatcher,
  ActionTracker,
  createDeferred,
  waitFor,
  safeStringify,
  safeParse,
  deepEqual,
  generateId,
  flattenErrors
}
