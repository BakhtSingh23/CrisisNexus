/**
 * ================================================
 * API INTEGRATION EXAMPLES
 * ================================================
 * 
 * Examples of how to integrate state management
 * with API service calls across different features
 */

// ================================================
// INCIDENT API INTEGRATION
// ================================================

import { useContext, useEffect } from 'react'
import { AppStateContext } from '../context/AppStateContext'
import { useAsync } from '../hooks/useStateManagement'
import {
  getIncidents,
  createIncident,
  updateIncident,
  deleteIncident,
  getIncidentById
} from '../services/incidentApiService'

/**
 * Hook for fetching all incidents
 */
export function useIncidents() {
  const appState = useContext(AppStateContext)
  
  const { data: incidents, error, isLoading, retry } = useAsync(
    async () => getIncidents(),
    []
  )
  
  // Auto-retry if we were offline
  useEffect(() => {
    if (appState.network.isOnline && error) {
      retry()
    }
  }, [appState.network.isOnline, error, retry])
  
  return {
    incidents: incidents || [],
    isLoading,
    error: appState.errors.get('incidents')?.message || error,
    retry
  }
}

/**
 * Hook for creating incident
 */
export function useCreateIncident() {
  const appState = useContext(AppStateContext)
  
  const create = async (incidentData) => {
    appState.loading.start('createIncident')
    
    try {
      const result = await createIncident(incidentData)
      appState.errors.clear('createIncident')
      return result
    } catch (error) {
      appState.errors.set('createIncident', error)
      
      // Queue for retry if offline
      if (!appState.network.isOnline) {
        appState.retry.add('createIncident', () =>
          createIncident(incidentData)
        )
      }
      throw error
    } finally {
      appState.loading.stop('createIncident')
    }
  }
  
  return {
    create,
    isLoading: appState.loading.is('createIncident'),
    error: appState.errors.get('createIncident'),
    clearError: () => appState.errors.clear('createIncident')
  }
}

/**
 * Hook for updating incident
 */
export function useUpdateIncident() {
  const appState = useContext(AppStateContext)
  
  const update = async (id, incidentData) => {
    const key = `updateIncident-${id}`
    appState.loading.start(key)
    
    try {
      const result = await updateIncident(id, incidentData)
      appState.errors.clear(key)
      return result
    } catch (error) {
      appState.errors.set(key, error)
      
      if (!appState.network.isOnline) {
        appState.retry.add(key, () =>
          updateIncident(id, incidentData)
        )
      }
      throw error
    } finally {
      appState.loading.stop(key)
    }
  }
  
  const getLoadingState = (id) => appState.loading.is(`updateIncident-${id}`)
  const getError = (id) => appState.errors.get(`updateIncident-${id}`)
  
  return {
    update,
    getLoadingState,
    getError,
    clearError: (id) => appState.errors.clear(`updateIncident-${id}`)
  }
}

// ================================================
// HOSPITAL API INTEGRATION
// ================================================

import {
  getHospitals,
  createHospital,
  updateHospital,
  getHospitalById
} from '../services/hospitalApiService'

export function useHospitals() {
  const appState = useContext(AppStateContext)
  
  const { data: hospitals, error, isLoading, retry } = useAsync(
    async () => getHospitals(),
    []
  )
  
  useEffect(() => {
    if (appState.network.isOnline && error) {
      retry()
    }
  }, [appState.network.isOnline, error, retry])
  
  return {
    hospitals: hospitals || [],
    isLoading,
    error: appState.errors.get('hospitals')?.message || error,
    retry
  }
}

export function useHospitalSearch(searchTerm) {
  const appState = useContext(AppStateContext)
  
  const { data: results, isLoading } = useAsync(
    async () => {
      if (!searchTerm) return []
      return getHospitals({ search: searchTerm })
    },
    [searchTerm]
  )
  
  return {
    results: results || [],
    isLoading: appState.loading.is(`hospitalSearch-${searchTerm}`)
  }
}

// ================================================
// AMBULANCE API INTEGRATION
// ================================================

import {
  getAmbulances,
  createAmbulance,
  updateAmbulanceStatus
} from '../services/ambulanceApiService'

export function useAmbulances(filters = {}) {
  const { data: ambulances, isLoading, error, retry } = useAsync(
    async () => getAmbulances(filters),
    [JSON.stringify(filters)]
  )
  
  return {
    ambulances: ambulances || [],
    isLoading,
    error,
    retry
  }
}

export function useUpdateAmbulanceStatus() {
  const appState = useContext(AppStateContext)
  
  const updateStatus = async (ambulanceId, status) => {
    const key = `updateAmbulance-${ambulanceId}`
    appState.loading.start(key)
    
    try {
      const result = await updateAmbulanceStatus(ambulanceId, status)
      appState.errors.clear(key)
      return result
    } catch (error) {
      appState.errors.set(key, error)
      throw error
    } finally {
      appState.loading.stop(key)
    }
  }
  
  return {
    updateStatus,
    isLoading: (id) => appState.loading.is(`updateAmbulance-${id}`),
    error: (id) => appState.errors.get(`updateAmbulance-${id}`)
  }
}

// ================================================
// DISPATCH API INTEGRATION
// ================================================

import {
  getDispatches,
  createDispatch,
  updateDispatch
} from '../services/dispatchApiService'

export function useDispatches(filters = {}) {
  const appState = useContext(AppStateContext)
  
  const { data: dispatches, isLoading, error, retry } = useAsync(
    async () => getDispatches(filters),
    [JSON.stringify(filters)]
  )
  
  useEffect(() => {
    if (appState.network.isOnline && error) {
      retry()
    }
  }, [appState.network.isOnline, error, retry])
  
  return {
    dispatches: dispatches || [],
    isLoading,
    error,
    retry
  }
}

export function useCreateDispatch() {
  const appState = useContext(AppStateContext)
  
  const create = async (dispatchData) => {
    appState.loading.start('createDispatch')
    
    try {
      const result = await createDispatch(dispatchData)
      appState.errors.clear('createDispatch')
      return result
    } catch (error) {
      appState.errors.set('createDispatch', error)
      
      if (!appState.network.isOnline) {
        appState.retry.add('createDispatch', () =>
          createDispatch(dispatchData)
        )
      }
      throw error
    } finally {
      appState.loading.stop('createDispatch')
    }
  }
  
  return {
    create,
    isLoading: appState.loading.is('createDispatch'),
    error: appState.errors.get('createDispatch'),
    clearError: () => appState.errors.clear('createDispatch')
  }
}

// ================================================
// COMBINED USAGE EXAMPLE
// ================================================

/**
 * Example: Incident creation with full state management
 */
export function CreateIncidentExample() {
  const appState = useContext(AppStateContext)
  const { create, isLoading, error, clearError } = useCreateIncident()
  
  const handleSubmit = async (formData) => {
    try {
      const incident = await create(formData)
      // Success - show notification
      console.log('Incident created:', incident)
      // Reset form here
    } catch (error) {
      // Error already in state, component will re-render
      // User sees error message from appState.errors
    }
  }
  
  return (
    <div>
      {error && (
        <div className="alert alert-error">
          <p>{error.message}</p>
          <button onClick={clearError}>Dismiss</button>
        </div>
      )}
      
      <form onSubmit={(e) => {
        e.preventDefault()
        handleSubmit(new FormData(e.target))
      }}>
        <input type="text" name="title" required disabled={isLoading} />
        <button type="submit" disabled={isLoading}>
          {isLoading ? 'Creating...' : 'Create Incident'}
        </button>
      </form>
      
      {appState.network.isOffline && (
        <p className="info">
          You're offline. This incident will be created when you're back online.
        </p>
      )}
    </div>
  )
}

/**
 * Example: Hospital list with search and filtering
 */
export function HospitalListExample() {
  const appState = useContext(AppStateContext)
  const { hospitals, isLoading, error, retry } = useHospitals()
  const [searchTerm, setSearchTerm] = useState('')
  
  const filteredHospitals = hospitals.filter(h =>
    h.name.toLowerCase().includes(searchTerm.toLowerCase())
  )
  
  if (error && !isLoading) {
    return (
      <div className="alert alert-error">
        <p>Failed to load hospitals</p>
        <button onClick={retry}>Try Again</button>
      </div>
    )
  }
  
  return (
    <div>
      {isLoading && <LoadingSpinner size="small" />}
      
      {!isLoading && (
        <>
          <input
            type="search"
            placeholder="Search hospitals..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          
          {filteredHospitals.length === 0 ? (
            <p>No hospitals found</p>
          ) : (
            <ul>
              {filteredHospitals.map(hospital => (
                <li key={hospital.id}>{hospital.name}</li>
              ))}
            </ul>
          )}
        </>
      )}
      
      {appState.retry.has('hospitals') && (
        <p className="info">Syncing hospital data...</p>
      )}
    </div>
  )
}

export default {
  // Incident hooks
  useIncidents,
  useCreateIncident,
  useUpdateIncident,
  
  // Hospital hooks
  useHospitals,
  useHospitalSearch,
  
  // Ambulance hooks
  useAmbulances,
  useUpdateAmbulanceStatus,
  
  // Dispatch hooks
  useDispatches,
  useCreateDispatch
}
