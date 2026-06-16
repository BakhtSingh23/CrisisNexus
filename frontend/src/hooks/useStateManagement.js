/**
 * ================================================
 * CUSTOM HOOKS FOR STATE MANAGEMENT
 * ================================================
 * 
 * Collection of reusable hooks for common state management patterns
 */

import { useState, useCallback, useEffect, useContext, useRef } from 'react'
import { AppStateContext } from '../context/AppStateContext'

// ================================================
// USELOADINGSTATE
// ================================================

/**
 * Hook for managing loading states
 * @param {string} key - Unique identifier for this loading state
 * @returns {Object} {isLoading, start, stop, set}
 */
export function useLoadingState(key) {
  const appState = useContext(AppStateContext)
  
  return {
    isLoading: appState.loading.is(key),
    start: () => appState.loading.start(key),
    stop: () => appState.loading.stop(key),
    set: (value) => appState.loading.set(key, value)
  }
}

// ================================================
// USEASYNC
// ================================================

/**
 * Hook for managing async operations
 * Handles loading, error, and data states automatically
 * 
 * @param {Function} asyncFunction - Async function to execute
 * @param {Array} dependencies - Dependencies for useEffect
 * @returns {Object} {data, error, isLoading, retry, reset}
 */
export function useAsync(asyncFunction, dependencies = []) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const appState = useContext(AppStateContext)
  
  const execute = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const result = await asyncFunction()
      setData(result)
      return result
    } catch (err) {
      const errorMessage = err.userMessage || err.message || 'An error occurred'
      setError(errorMessage)
      appState.errors.set(`async-${Date.now()}`, errorMessage)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [asyncFunction, appState.errors])
  
  const retry = useCallback(() => {
    return execute()
  }, [execute])
  
  const reset = useCallback(() => {
    setData(null)
    setError(null)
    setIsLoading(false)
  }, [])
  
  useEffect(() => {
    execute()
  }, dependencies)
  
  return {
    data,
    error,
    isLoading,
    retry,
    reset
  }
}

// ================================================
// USERETRY
// ================================================

/**
 * Hook for retrying failed operations with exponential backoff
 * 
 * @param {Function} operation - Function to retry
 * @param {Object} options - {maxAttempts, initialDelay, maxDelay}
 * @returns {Object} {retry, isRetrying, attempts, lastError}
 */
export function useRetry(operation, options = {}) {
  const {
    maxAttempts = 3,
    initialDelay = 1000,
    maxDelay = 10000
  } = options
  
  const [isRetrying, setIsRetrying] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [lastError, setLastError] = useState(null)
  const timeoutRef = useRef(null)
  
  const retry = useCallback(async () => {
    let currentAttempt = 0
    
    while (currentAttempt < maxAttempts) {
      try {
        setIsRetrying(true)
        const result = await operation()
        setAttempts(0)
        setLastError(null)
        setIsRetrying(false)
        return result
      } catch (err) {
        currentAttempt++
        setAttempts(currentAttempt)
        setLastError(err)
        
        if (currentAttempt < maxAttempts) {
          // Exponential backoff with jitter
          const delay = Math.min(
            initialDelay * Math.pow(2, currentAttempt - 1),
            maxDelay
          ) + Math.random() * 1000
          
          await new Promise(resolve => {
            timeoutRef.current = setTimeout(resolve, delay)
          })
        }
      }
    }
    
    setIsRetrying(false)
    throw lastError
  }, [operation, maxAttempts, initialDelay, maxDelay, lastError])
  
  const cancel = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    setIsRetrying(false)
  }, [])
  
  return {
    retry,
    cancel,
    isRetrying,
    attempts,
    lastError
  }
}

// ================================================
// USEERRORHANDLER
// ================================================

/**
 * Hook for handling and recovering from errors
 * 
 * @returns {Object} {error, setError, clearError, addError, getErrors, hasError}
 */
export function useErrorHandler() {
  const [errors, setErrors] = useState({})
  
  const setError = useCallback((key, error) => {
    setErrors(prev => ({
      ...prev,
      [key]: {
        message: error.userMessage || error.message || String(error),
        type: error.type || 'error',
        code: error.status,
        timestamp: Date.now()
      }
    }))
  }, [])
  
  const clearError = useCallback((key) => {
    setErrors(prev => {
      const newErrors = { ...prev }
      delete newErrors[key]
      return newErrors
    })
  }, [])
  
  const clearAllErrors = useCallback(() => {
    setErrors({})
  }, [])
  
  const hasError = useCallback((key) => {
    return !!errors[key]
  }, [errors])
  
  const getError = useCallback((key) => {
    return errors[key] || null
  }, [errors])
  
  return {
    errors,
    setError,
    clearError,
    clearAllErrors,
    hasError,
    getError
  }
}

// ================================================
// USENETWORKSTATUS
// ================================================

/**
 * Hook for detecting network status
 * 
 * @returns {Object} {isOnline, isOffline, wasOffline}
 */
export function useNetworkStatus() {
  const appState = useContext(AppStateContext)
  const [wasOffline, setWasOffline] = useState(false)
  
  useEffect(() => {
    if (!appState.network.isOnline && !wasOffline) {
      setWasOffline(true)
    } else if (appState.network.isOnline && wasOffline) {
      setWasOffline(false)
      // Auto-retry any queued operations
    }
  }, [appState.network.isOnline, wasOffline])
  
  return {
    isOnline: appState.network.isOnline,
    isOffline: appState.network.isOffline,
    wasOffline
  }
}

// ================================================
// USESESSIONSTATUS
// ================================================

/**
 * Hook for checking session status and recovery
 * 
 * @returns {Object} {isExpired, restore, isRestoring}
 */
export function useSessionStatus() {
  const appState = useContext(AppStateContext)
  
  return {
    isExpired: appState.session.isExpired,
    isRestoring: appState.session.isRestoring,
    restore: appState.session.restore,
    markExpired: appState.session.markExpired,
    clearExpired: appState.session.clearExpired
  }
}

// ================================================
// USEDEBOUNCEDVALUE
// ================================================

/**
 * Hook for debouncing values (useful for search, filters)
 * 
 * @param {any} value - Value to debounce
 * @param {number} delay - Debounce delay in ms
 * @returns {any} Debounced value
 */
export function useDebouncedValue(value, delay = 500) {
  const [debouncedValue, setDebouncedValue] = useState(value)
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)
    
    return () => clearTimeout(timer)
  }, [value, delay])
  
  return debouncedValue
}

// ================================================
// USETHROTTLEDVALUE
// ================================================

/**
 * Hook for throttling values (useful for scroll, resize)
 * 
 * @param {any} value - Value to throttle
 * @param {number} interval - Throttle interval in ms
 * @returns {any} Throttled value
 */
export function useThrottledValue(value, interval = 500) {
  const [throttledValue, setThrottledValue] = useState(value)
  const lastUpdatedRef = useRef(Date.now())
  
  useEffect(() => {
    const now = Date.now()
    
    if (now >= lastUpdatedRef.current + interval) {
      lastUpdatedRef.current = now
      setThrottledValue(value)
    } else {
      const timer = setTimeout(() => {
        lastUpdatedRef.current = Date.now()
        setThrottledValue(value)
      }, interval - (now - lastUpdatedRef.current))
      
      return () => clearTimeout(timer)
    }
  }, [value, interval])
  
  return throttledValue
}

// ================================================
// USEPREVIOUS
// ================================================

/**
 * Hook for accessing previous value
 * 
 * @param {any} value - Current value
 * @returns {any} Previous value
 */
export function usePrevious(value) {
  const ref = useRef()
  
  useEffect(() => {
    ref.current = value
  }, [value])
  
  return ref.current
}

// ================================================
// USEMOUNTEDSTATE
// ================================================

/**
 * Hook to check if component is mounted
 * Prevents state updates on unmounted components
 * 
 * @returns {Object} {isMounted, check}
 */
export function useMountedState() {
  const [isMounted, setIsMounted] = useState(false)
  
  useEffect(() => {
    setIsMounted(true)
    return () => setIsMounted(false)
  }, [])
  
  return {
    isMounted,
    check: useCallback((callback) => {
      if (isMounted) {
        callback()
      }
    }, [isMounted])
  }
}
