/**
 * ================================================
 * AMBULANCE API SERVICE
 * ================================================
 * 
 * Service layer for ambulance-related API operations
 * Handles ambulance tracking, status updates, and assignments
 */

import { apiGet, apiPost, apiPut } from './apiClient'

// ================================================
// AMBULANCE CONSTANTS
// ================================================

export const AMBULANCE_STATUS = {
  IDLE: 'idle',
  RESPONDING: 'responding',
  ON_SCENE: 'on-scene',
  IN_TRANSIT: 'in-transit',
  AT_HOSPITAL: 'at-hospital',
  MAINTENANCE: 'maintenance',
  UNAVAILABLE: 'unavailable'
}

export const AMBULANCE_TYPE = {
  BASIC: 'basic',
  ADVANCED: 'advanced',
  CRITICAL_CARE: 'critical-care',
  PEDIATRIC: 'pediatric',
  MATERNAL: 'maternal'
}

export const EQUIPMENT_STATUS = {
  OPERATIONAL: 'operational',
  NEEDS_MAINTENANCE: 'needs-maintenance',
  OUT_OF_SERVICE: 'out-of-service'
}

// ================================================
// AMBULANCE API FUNCTIONS
// ================================================

/**
 * Get all ambulances
 * @param {Object} filters - Optional filters {status, type, zone}
 * @returns {Promise<Array>} List of ambulances
 */
export const getAmbulances = async (filters = {}) => {
  try {
    const response = await apiGet('/ambulances', { params: filters })
    // Return the ambulances array from the response
    return response.data.ambulances || response.data || []
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch ambulances')
  }
}

/**
 * Get ambulance by ID
 * @param {string} ambulanceId - ID of ambulance
 * @returns {Promise<Object>} Ambulance details
 */
export const getAmbulanceById = async (ambulanceId) => {
  try {
    const response = await apiGet(`/ambulances/${ambulanceId}`)
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch ambulance')
  }
}

/**
 * Update ambulance status
 * @param {string} ambulanceId - ID of ambulance
 * @param {string} status - New status
 * @returns {Promise<Object>} Updated ambulance
 */
export const updateAmbulanceStatus = async (ambulanceId, status) => {
  try {
    const response = await apiPut(
      `/ambulances/${ambulanceId}/status`,
      {
        status,
        updatedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to update ambulance status')
  }
}

/**
 * Update ambulance location
 * @param {string} ambulanceId - ID of ambulance
 * @param {Object} location - Location data {latitude, longitude, altitude, accuracy}
 * @returns {Promise<Object>} Updated ambulance
 */
export const updateAmbulanceLocation = async (ambulanceId, location) => {
  try {
    const response = await apiPut(
      `/ambulances/${ambulanceId}/location`,
      {
        ...location,
        updatedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to update ambulance location')
  }
}

/**
 * Assign ambulance to incident
 * @param {string} ambulanceId - ID of ambulance
 * @param {string} incidentId - ID of incident
 * @param {Object} assignmentData - Assignment details
 * @returns {Promise<Object>} Updated ambulance with assignment
 */
export const assignToIncident = async (
  ambulanceId,
  incidentId,
  assignmentData = {}
) => {
  try {
    const response = await apiPost(
      `/ambulances/${ambulanceId}/assignments`,
      {
        incidentId,
        ...assignmentData,
        assignedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to assign ambulance to incident')
  }
}

/**
 * Complete ambulance assignment
 * @param {string} ambulanceId - ID of ambulance
 * @param {string} assignmentId - ID of assignment
 * @param {Object} completionData - Completion details
 * @returns {Promise<Object>} Updated assignment
 */
export const completeAssignment = async (
  ambulanceId,
  assignmentId,
  completionData = {}
) => {
  try {
    const response = await apiPost(
      `/ambulances/${ambulanceId}/assignments/${assignmentId}/complete`,
      {
        ...completionData,
        completedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to complete assignment')
  }
}

/**
 * Get ambulance crew information
 * @param {string} ambulanceId - ID of ambulance
 * @returns {Promise<Object>} Crew details
 */
export const getAmbulanceCrew = async (ambulanceId) => {
  try {
    const response = await apiGet(`/ambulances/${ambulanceId}/crew`)
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch ambulance crew')
  }
}

/**
 * Update equipment status
 * @param {string} ambulanceId - ID of ambulance
 * @param {Object} equipmentData - Equipment details {item, status, notes}
 * @returns {Promise<Object>} Updated equipment
 */
export const updateEquipmentStatus = async (ambulanceId, equipmentData) => {
  try {
    const response = await apiPost(
      `/ambulances/${ambulanceId}/equipment`,
      {
        ...equipmentData,
        updatedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to update equipment status')
  }
}

/**
 * Get ambulance assignments history
 * @param {string} ambulanceId - ID of ambulance
 * @param {Object} filters - Optional filters {status, startDate, endDate, limit}
 * @returns {Promise<Array>} List of assignments
 */
export const getAssignmentHistory = async (ambulanceId, filters = {}) => {
  try {
    const response = await apiGet(
      `/ambulances/${ambulanceId}/assignments`,
      { params: filters }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch assignment history')
  }
}

/**
 * Get ambulance route/navigation
 * @param {string} ambulanceId - ID of ambulance
 * @param {string} destination - Destination address or coordinates
 * @returns {Promise<Object>} Route information
 */
export const getAmbulanceRoute = async (ambulanceId, destination) => {
  try {
    const response = await apiGet(
      `/ambulances/${ambulanceId}/route`,
      { params: { destination } }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch route information')
  }
}

/**
 * Get ambulance performance metrics
 * @param {string} ambulanceId - ID of ambulance
 * @param {Object} filters - Optional filters {startDate, endDate}
 * @returns {Promise<Object>} Performance metrics
 */
export const getPerformanceMetrics = async (ambulanceId, filters = {}) => {
  try {
    const response = await apiGet(
      `/ambulances/${ambulanceId}/metrics`,
      { params: filters }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch performance metrics')
  }
}

/**
 * Get ambulances near location
 * @param {Object} location - Location {latitude, longitude}
 * @param {number} radius - Search radius in km
 * @returns {Promise<Array>} List of nearby ambulances
 */
export const getNearbyAmbulances = async (location, radius = 10) => {
  try {
    const response = await apiGet(
      '/ambulances/nearby',
      { params: { ...location, radius } }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch nearby ambulances')
  }
}

export default {
  getAmbulances,
  getAmbulanceById,
  updateAmbulanceStatus,
  updateAmbulanceLocation,
  assignToIncident,
  completeAssignment,
  getAmbulanceCrew,
  updateEquipmentStatus,
  getAssignmentHistory,
  getAmbulanceRoute,
  getPerformanceMetrics,
  getNearbyAmbulances
}
