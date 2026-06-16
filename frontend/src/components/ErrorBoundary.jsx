/**
 * ================================================
 * ERROR BOUNDARY COMPONENT
 * ================================================
 * 
 * React Error Boundary to catch and handle runtime errors
 * Prevents app crashes and displays graceful error UI
 */

import React from 'react'
import './ErrorBoundary.css'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorCount: 0
    }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true }
  }

  componentDidCatch(error, errorInfo) {
    const { onError } = this.props
    
    this.setState(prev => ({
      error,
      errorInfo,
      errorCount: prev.errorCount + 1
    }))

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Error Boundary caught:', error, errorInfo)
    }

    // Call optional error callback
    if (typeof onError === 'function') {
      onError(error, errorInfo)
    }
  }

  resetError = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    })
  }

  render() {
    const { hasError, error, errorInfo, errorCount } = this.state
    const { fallback, children } = this.props

    if (hasError) {
      // Use custom fallback if provided
      if (typeof fallback === 'function') {
        return fallback({
          error,
          resetError: this.resetError,
          errorCount
        })
      }

      // Default error UI
      return (
        <div className="error-boundary-container">
          <div className="error-boundary-content">
            <div className="error-icon">⚠️</div>
            <h1 className="error-title">
              {errorCount > 2 ? "Something went wrong" : "Oops! An error occurred"}
            </h1>
            
            <p className="error-description">
              {errorCount > 2
                ? "We're experiencing issues. Please refresh the page or contact support."
                : "The application encountered an unexpected error. Please try again."}
            </p>

            {process.env.NODE_ENV === 'development' && error && (
              <details className="error-details">
                <summary>Error Details (Development)</summary>
                <pre className="error-stack">
                  {error.toString()}
                  {errorInfo?.componentStack}
                </pre>
              </details>
            )}

            <div className="error-actions">
              <button 
                onClick={this.resetError}
                className="error-button primary"
              >
                Try Again
              </button>
              <button 
                onClick={() => window.location.href = '/'}
                className="error-button secondary"
              >
                Go Home
              </button>
            </div>
          </div>
        </div>
      )
    }

    return children
  }
}

export default ErrorBoundary
