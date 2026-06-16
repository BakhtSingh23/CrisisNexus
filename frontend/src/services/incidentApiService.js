/**
 * ================================================
 * INCIDENT API SERVICE
 * ================================================
 * 
 * Service layer for incident-related API operations
 * Handles reporting, retrieving, and updating incidents
 */

import { apiGet, apiPost, apiPut, apiDelete } from './apiClient'

// ================================================
// INCIDENT TYPES & CONSTANTS
// ================================================

export const INCIDENT_TYPES = {
  MEDICAL_EMERGENCY: 'medical_emergency',
  FIRE: 'fire',
  DROWNING: 'drowning',
  CARDIAC_ARREST: 'cardiac_arrest',
  CHOKING: 'choking',
  POISONING: 'poisoning',
  ACCIDENT: 'accident',
  NATURAL_DISASTER: 'natural_disaster',
  VIOLENCE: 'violence',
  OTHER: 'other'
}

export const INCIDENT_SEVERITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
}

export const INCIDENT_STATUS = {
  REPORTED: 'reported',
  ACCEPTED: 'accepted',
  IN_TRANSIT: 'in-transit',
  ON_SCENE: 'on-scene',
  RESOLVED: 'resolved',
  CANCELLED: 'cancelled'
}

// ================================================
// INCIDENT API FUNCTIONS
// ================================================

/**
 * Report a new incident
 * @param {Object} incidentData - Incident details
 * @returns {Promise<Object>} Created incident with ID
 */
export const reportIncident = async (incidentData) => {
  try {
    const response = await apiPost('/incidents', {
      ...incidentData,
      reportedAt: new Date().toISOString()
    })
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to report incident')
  }
}

/**
 * Get incident by ID
 * @param {string} incidentId - ID of incident to retrieve
 * @returns {Promise<Object>} Incident details
 */
export const getIncidentById = async (incidentId) => {
  try {
    const response = await apiGet(`/incidents/${incidentId}`)
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch incident')
  }
}

/**
 * Get all incidents with optional filters
 * @param {Object} filters - Query filters (status, type, severity, etc.)
 * @returns {Promise<Array>} List of incidents
 */
export const getIncidents = async (filters = {}) => {
  try {
    const response = await apiGet('/incidents', { params: filters })
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch incidents')
  }
}

/**
 * Get incidents reported by current user
 * @param {Object} filters - Optional filters
 * @returns {Promise<Array>} User's incidents
 */
export const getMyIncidents = async (filters = {}) => {
  try {
    const response = await apiGet('/incidents/my-incidents', { params: filters })
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch your incidents')
  }
}

/**
 * Update incident status
 * @param {string} incidentId - ID of incident
 * @param {string} status - New status
 * @param {Object} updateData - Additional status update data
 * @returns {Promise<Object>} Updated incident
 */
export const updateIncidentStatus = async (incidentId, status, updateData = {}) => {
  try {
    const response = await apiPut(`/incidents/${incidentId}/status`, {
      status,
      ...updateData,
      updatedAt: new Date().toISOString()
    })
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to update incident status')
  }
}

/**
 * Cancel an incident
 * @param {string} incidentId - ID of incident to cancel
 * @param {string} reason - Reason for cancellation
 * @returns {Promise<Object>} Cancelled incident
 */
export const cancelIncident = async (incidentId, reason = '') => {
  try {
    const response = await apiPut(`/incidents/${incidentId}/cancel`, {
      reason,
      cancelledAt: new Date().toISOString()
    })
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to cancel incident')
  }
}

/**
 * Update incident location
 * @param {string} incidentId - ID of incident
 * @param {Object} location - Location coordinates {latitude, longitude, address}
 * @returns {Promise<Object>} Updated incident
 */
export const updateIncidentLocation = async (incidentId, location) => {
  try {
    const response = await apiPut(`/incidents/${incidentId}/location`, location)
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to update incident location')
  }
}

/**
 * Assign ambulance to incident
 * @param {string} incidentId - ID of incident
 * @param {string} ambulanceId - ID of ambulance to assign
 * @returns {Promise<Object>} Updated incident
 */
export const assignAmbulanceToIncident = async (incidentId, ambulanceId) => {
  try {
    const response = await apiPost(
      `/incidents/${incidentId}/assign-ambulance`,
      { ambulanceId }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to assign ambulance')
  }
}

/**
 * Delete incident (admin only)
 * @param {string} incidentId - ID of incident
 * @returns {Promise<void>}
 */
export const deleteIncident = async (incidentId) => {
  try {
    await apiDelete(`/incidents/${incidentId}`)
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to delete incident')
  }
}

export default {
  reportIncident,
  getIncidentById,
  getIncidents,
  getMyIncidents,
  updateIncidentStatus,
  cancelIncident,
  updateIncidentLocation,
  assignAmbulanceToIncident,
  deleteIncident
}
