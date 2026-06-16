/**
 * ================================================
 * LOADING OVERLAY COMPONENT
 * ================================================
 * 
 * Global loading indicator shown during async operations
 * Provides visual feedback that something is happening
 */

import React, { useContext } from 'react'
import { AppStateContext } from '../context/AppStateContext'
import './LoadingOverlay.css'

/**
 * LoadingOverlay - Shows a loading spinner when any operation is loading
 */
function LoadingOverlay() {
  const appState = useContext(AppStateContext)
  
  // Check if any loading operation is active
  const isAnyLoading = Object.values(appState.loading.states).some(state => state === true)
  
  if (!isAnyLoading) {
    return null
  }
  
  return (
    <div className="loading-overlay">
      <div className="loading-content">
        <div className="spinner">
          <div className="spinner-ring"></div>
          <div className="spinner-ring"></div>
          <div className="spinner-ring"></div>
          <div className="spinner-ring"></div>
        </div>
        <p className="loading-text">Loading...</p>
      </div>
    </div>
  )
}

/**
 * LoadingSpinner - Standalone spinner component
 */
export function LoadingSpinner({ size = 'medium', message = '' }) {
  const sizeClass = `spinner-${size}`
  
  return (
    <div className={`loading-spinner ${sizeClass}`}>
      <div className="spinner">
        <div className="spinner-ring"></div>
        <div className="spinner-ring"></div>
        <div className="spinner-ring"></div>
        <div className="spinner-ring"></div>
      </div>
      {message && <p className="spinner-message">{message}</p>}
    </div>
  )
}

/**
 * SkeletonLoader - Placeholder while loading content
 */
export function SkeletonLoader({ width = '100%', height = '20px', count = 3, circle = false }) {
  return (
    <div className="skeleton-loader">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={`skeleton-item ${circle ? 'circle' : ''}`}
          style={{
            width: circle ? height : width,
            height,
            borderRadius: circle ? '50%' : '4px'
          }}
        ></div>
      ))}
    </div>
  )
}

/**
 * LoadingState - Shows loading state or content
 */
export function LoadingState({ isLoading, error, children, fallback = null }) {
  if (isLoading) {
    return fallback || <LoadingSpinner size="small" />
  }
  
  if (error) {
    return (
      <div className="loading-state-error">
        <p>Failed to load content</p>
        <small>{error}</small>
      </div>
    )
  }
  
  return children
}

export default LoadingOverlay
