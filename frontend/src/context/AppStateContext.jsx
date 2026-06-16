/**
 * ================================================
 * GLOBAL STATE MANAGEMENT CONTEXT
 * ================================================
 * 
 * Centralized state management for app-wide concerns:
 * - Loading states
 * - Error handling
 * - Success/info notifications
 * - Network status
 * - API retry logic
 * - Session state
 */

import React, { createContext, useCallback, useState, useEffect } from 'react'

export const AppStateContext = createContext()

export function AppStateProvider({ children }) {
  // ================================================
  // LOADING STATES
  // ================================================
  
  const [loadingStates, setLoadingStates] = useState({})
  
  const setLoading = useCallback((key, isLoading) => {
    setLoadingStates(prev => ({
      ...prev,
      [key]: isLoading
    }))
  }, [])
  
  const isLoading = useCallback((key) => {
    return loadingStates[key] ?? false
  }, [loadingStates])
  
  const startLoading = useCallback((key) => setLoading(key, true), [setLoading])
  const stopLoading = useCallback((key) => setLoading(key, false), [setLoading])
  
  // ================================================
  // ERROR STATES
  // ================================================
  
  const [errors, setErrors] = useState({})
  
  const setError = useCallback((key, error) => {
    setErrors(prev => ({
      ...prev,
      [key]: error
    }))
  }, [])
  
  const clearError = useCallback((key) => {
    setErrors(prev => {
      const newErrors = { ...prev }
      delete newErrors[key]
      return newErrors
    })
  }, [])
  
  const getError = useCallback((key) => {
    return errors[key] ?? null
  }, [errors])
  
  // ================================================
  // NETWORK STATUS
  // ================================================
  
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  
  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])
  
  // ================================================
  // RETRY MANAGEMENT
  // ================================================
  
  const [retryQueues, setRetryQueues] = useState({})
  
  const addToRetryQueue = useCallback((key, operation) => {
    setRetryQueues(prev => ({
      ...prev,
      [key]: operation
    }))
  }, [])
  
  const clearRetryQueue = useCallback((key) => {
    setRetryQueues(prev => {
      const newQueues = { ...prev }
      delete newQueues[key]
      return newQueues
    })
  }, [])
  
  const hasRetryableOperation = useCallback((key) => {
    return !!retryQueues[key]
  }, [retryQueues])
  
  // ================================================
  // AUTO-RETRY ON NETWORK RECONNECTION
  // ================================================
  
  useEffect(() => {
    if (isOnline && Object.keys(retryQueues).length > 0) {
      // Wait a moment for network to fully stabilize
      const timer = setTimeout(() => {
        Object.entries(retryQueues).forEach(([key, operation]) => {
          if (typeof operation === 'function') {
            operation()
              .then(() => clearRetryQueue(key))
              .catch(() => {
                // Keep in retry queue for next reconnection
              })
          }
        })
      }, 1000)
      
      return () => clearTimeout(timer)
    }
  }, [isOnline, retryQueues, clearRetryQueue])
  
  // ================================================
  // SESSION STATE
  // ================================================
  
  const [sessionExpired, setSessionExpired] = useState(false)
  const [isSessionRestoring, setIsSessionRestoring] = useState(false)
  
  const restoreSession = useCallback(() => {
    setIsSessionRestoring(true)
    // Session will be restored via auth context
  }, [])
  
  const markSessionExpired = useCallback(() => {
    setSessionExpired(true)
  }, [])
  
  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false)
  }, [])
  
  // ================================================
  // CONTEXT VALUE
  // ================================================
  
  const value = {
    // Loading states
    loading: {
      set: setLoading,
      is: isLoading,
      start: startLoading,
      stop: stopLoading,
      states: loadingStates
    },
    
    // Error states
    errors: {
      set: setError,
      get: getError,
      clear: clearError,
      all: errors
    },
    
    // Network status
    network: {
      isOnline,
      isOffline: !isOnline
    },
    
    // Retry queue
    retry: {
      add: addToRetryQueue,
      clear: clearRetryQueue,
      has: hasRetryableOperation,
      queues: retryQueues
    },
    
    // Session
    session: {
      isExpired: sessionExpired,
      isRestoring: isSessionRestoring,
      markExpired: markSessionExpired,
      clearExpired: clearSessionExpired,
      restore: restoreSession
    }
  }
  
  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  )
}
