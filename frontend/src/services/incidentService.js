/**
 * Incident Service - Handles incident reporting and status tracking
 * Integrates with backend API and Socket.IO for real-time updates
 */

import api from './api'
import { emitSocketEvent, isSocketConnected, onSocketEvent, offSocketEvent } from './socketService'

// Incident severity levels
export const INCIDENT_SEVERITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
}

// Incident types - must match backend Incident model enum
export const INCIDENT_TYPES = [
  { value: 'road_accident', label: 'Road Accident', icon: '🚗' },
  { value: 'medical_emergency', label: 'Medical Emergency', icon: '🏥' },
  { value: 'fire', label: 'Fire', icon: '🔥' },
  { value: 'natural_disaster', label: 'Natural Disaster', icon: '🌪️' },
  { value: 'violence_crime', label: 'Violence/Crime', icon: '⚠️' },
  { value: 'drowning', label: 'Drowning', icon: '💧' },
  { value: 'cardiac_arrest', label: 'Cardiac Arrest', icon: '❤️' },
  { value: 'choking', label: 'Choking', icon: '🫀' },
  { value: 'poisoning', label: 'Poisoning', icon: '☠️' },
  { value: 'other', label: 'Other', icon: '❓' }
]

// Incident status
export const INCIDENT_STATUS = {
  REPORTED: 'reported',
  ACCEPTED: 'accepted',
  IN_TRANSIT: 'in-transit',
  ON_SCENE: 'on-scene',
  RESOLVED: 'resolved',
  CANCELLED: 'cancelled'
}

/**
 * Report a new incident
 */
export const reportIncident = async (incidentData) => {
  try {
    const response = await api.post('/incidents', {
      ...incidentData,
      reportedAt: new Date().toISOString()
    })
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to report incident')
  }
}

/**
 * Get incident by ID
 */
export const getIncidentById = async (id) => {
  try {
    const response = await api.get(`/incidents/${id}`)
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch incident')
  }
}

/**
 * Get all incidents (with optional filters)
 */
export const getIncidents = async (filters = {}) => {
  try {
    const response = await api.get('/incidents', { params: filters })
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch incidents')
  }
}

/**
 * Get incidents reported by current user
 */
export const getMyIncidents = async () => {
  try {
    const response = await api.get('/incidents/my-incidents')
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch your incidents')
  }
}

/**
 * Update incident status
 */
export const updateIncidentStatus = async (id, status) => {
  try {
    const response = await api.put(`/incidents/${id}/status`, { status })
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to update incident status')
  }
}

/**
 * Cancel incident
 */
export const cancelIncident = async (id, reason) => {
  try {
    const response = await api.put(`/incidents/${id}/cancel`, { reason })
    return response.data
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to cancel incident')
  }
}

/**
 * Subscribe to incident updates via Socket.IO
 */
export const subscribeToIncidentUpdates = (incidentId, callback) => {
  if (!isSocketConnected()) {
    console.warn('Socket.IO not connected')
    return () => {}
  }

  // Listen for incident status updates
  const unsubscribeStatus = onSocketEvent(
    `incident:${incidentId}:status`,
    (data) => callback({ type: 'status', data })
  )

  // Listen for ambulance assignment
  const unsubscribeAmbulance = onSocketEvent(
    `incident:${incidentId}:ambulance`,
    (data) => callback({ type: 'ambulance', data })
  )

  // Listen for location updates
  const unsubscribeLocation = onSocketEvent(
    `incident:${incidentId}:location`,
    (data) => callback({ type: 'location', data })
  )

  // Return cleanup function
  return () => {
    offSocketEvent(`incident:${incidentId}:status`)
    offSocketEvent(`incident:${incidentId}:ambulance`)
    offSocketEvent(`incident:${incidentId}:location`)
  }
}

/**
 * Subscribe to incidents list updates
 */
export const subscribeToIncidentsUpdates = (callback) => {
  if (!isSocketConnected()) {
    console.warn('Socket.IO not connected')
    return () => {}
  }

  const unsubscribeNew = onSocketEvent('incident:new', (data) =>
    callback({ type: 'new', data })
  )

  const unsubscribeUpdated = onSocketEvent('incident:updated', (data) =>
    callback({ type: 'updated', data })
  )

  return () => {
    offSocketEvent('incident:new')
    offSocketEvent('incident:updated')
  }
}

/**
 * Get incident type label and icon
 */
export const getIncidentTypeInfo = (type) => {
  const typeInfo = INCIDENT_TYPES.find(t => t.value === type)
  return typeInfo || { value: type, label: type, icon: '❓' }
}

/**
 * Get severity color
 */
export const getSeverityColor = (severity) => {
  const colors = {
    [INCIDENT_SEVERITY.LOW]: '#4CAF50',
    [INCIDENT_SEVERITY.MEDIUM]: '#FFC107',
    [INCIDENT_SEVERITY.HIGH]: '#FF9800',
    [INCIDENT_SEVERITY.CRITICAL]: '#F44336'
  }
  return colors[severity] || '#999'
}

/**
 * Get severity badge class
 */
export const getSeverityClass = (severity) => {
  return `severity-${severity}`
}

/**
 * Validate incident form data
 */
export const validateIncidentData = (data) => {
  const errors = {}

  if (!data.incidentType || data.incidentType.trim() === '') {
    errors.incidentType = 'Incident type is required'
  }

  if (!data.severityLevel) {
    errors.severityLevel = 'Severity level is required'
  }

  if (!data.location?.address || data.location.address.trim() === '') {
    errors.location = 'Location is required'
  }

  if (!data.description || data.description.trim() === '') {
    errors.description = 'Description is required'
  }

  if (!data.victimCount || data.victimCount < 1) {
    errors.victimCount = 'Must have at least 1 victim'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  }
}

/**
 * Format incident data for display
 */
export const formatIncidentForDisplay = (incident) => {
  return {
    ...incident,
    typeInfo: getIncidentTypeInfo(incident.incidentType),
    severityColor: getSeverityColor(incident.severityLevel),
    reportedAtFormatted: new Date(incident.reportedAt).toLocaleString(),
    statusLabel: incident.status?.charAt(0).toUpperCase() + incident.status?.slice(1)
  }
}

/**
 * Calculate incident age (time since reported)
 */
export const getIncidentAge = (reportedAt) => {
  const now = new Date()
  const reported = new Date(reportedAt)
  const diffMs = now - reported
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return `${diffDays}d ago`
}

/**
 * Check if incident is still active
 */
export const isIncidentActive = (status) => {
  const inactiveStatuses = [
    INCIDENT_STATUS.RESOLVED,
    INCIDENT_STATUS.CANCELLED
  ]
  return !inactiveStatuses.includes(status)
}

export const incidentService = {
  // API methods
  reportIncident,
  getIncidentById,
  getIncidents,
  getMyIncidents,
  updateIncidentStatus,
  cancelIncident,

  // Socket.IO methods
  subscribeToIncidentUpdates,
  subscribeToIncidentsUpdates,

  // Utility methods
  getIncidentTypeInfo,
  getSeverityColor,
  getSeverityClass,
  validateIncidentData,
  formatIncidentForDisplay,
  getIncidentAge,
  isIncidentActive,

  // Constants
  INCIDENT_TYPES,
  INCIDENT_SEVERITY,
  INCIDENT_STATUS
}

export default incidentService
