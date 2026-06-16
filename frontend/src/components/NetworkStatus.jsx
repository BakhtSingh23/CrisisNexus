/**
 * ================================================
 * NETWORK STATUS COMPONENT
 * ================================================
 * 
 * Shows network status indicator and offline message
 * Allows users to see when they lose/regain connection
 */

import React, { useContext, useEffect, useState } from 'react'
import { AppStateContext } from '../context/AppStateContext'
import './NetworkStatus.css'

/**
 * NetworkStatus - Shows connection status
 */
function NetworkStatus() {
  const appState = useContext(AppStateContext)
  const [showMessage, setShowMessage] = useState(false)
  
  useEffect(() => {
    if (!appState.network.isOnline) {
      setShowMessage(true)
    } else {
      // Hide message after 3 seconds when coming back online
      const timer = setTimeout(() => {
        setShowMessage(false)
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [appState.network.isOnline])
  
  // Get number of operations waiting to retry
  const retryCount = Object.keys(appState.retry.queues).length
  
  return (
    <>
      {!appState.network.isOnline && showMessage && (
        <div className="network-status offline">
          <div className="network-content">
            <span className="network-icon">⚠️</span>
            <div className="network-text">
              <p className="network-title">You're offline</p>
              <p className="network-message">
                {retryCount > 0
                  ? `${retryCount} operation${retryCount !== 1 ? 's' : ''} waiting to sync`
                  : 'Waiting for connection...'}
              </p>
            </div>
          </div>
        </div>
      )}
      
      {appState.network.isOnline && !showMessage && (
        <div className="network-status-indicator">
          <span className="indicator-dot"></span>
        </div>
      )}
    </>
  )
}

/**
 * NetworkStatusBanner - Large banner version
 */
export function NetworkStatusBanner() {
  const appState = useContext(AppStateContext)
  
  if (appState.network.isOnline) {
    return null
  }
  
  return (
    <div className="network-banner offline-banner">
      <div className="banner-icon">📡</div>
      <div className="banner-message">
        <h3>Connection Lost</h3>
        <p>You're offline. Changes will sync when you're back online.</p>
      </div>
    </div>
  )
}

/**
 * WithNetworkCheck - HOC that disables content when offline
 */
export function WithNetworkCheck({ children, fallback = null, required = false }) {
  const appState = useContext(AppStateContext)
  
  if (required && !appState.network.isOnline) {
    return fallback || (
      <div className="network-check-fallback">
        <p>This feature requires an internet connection</p>
      </div>
    )
  }
  
  return children
}

/**
 * useNetworkStatus - Hook to get network status
 */
export function useNetworkStatus() {
  const appState = useContext(AppStateContext)
  
  return {
    isOnline: appState.network.isOnline,
    isOffline: appState.network.isOffline,
    hasRetryableOperations: Object.keys(appState.retry.queues).length > 0
  }
}

export default NetworkStatus
