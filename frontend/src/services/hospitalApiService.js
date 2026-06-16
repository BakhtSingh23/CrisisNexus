/**
 * ================================================
 * HOSPITAL API SERVICE
 * ================================================
 * 
 * Service layer for hospital-related API operations
 * Handles bed availability, ICU status, readiness, and patient alerts
 */

import { apiGet, apiPost, apiPut } from './apiClient'

// ================================================
// HOSPITAL CONSTANTS
// ================================================

export const HOSPITAL_STATUS = {
  READY: 'ready',
  LIMITED: 'limited',
  OVERLOADED: 'overloaded',
  CLOSED: 'closed'
}

export const BED_TYPES = {
  GENERAL: 'general',
  ICU: 'icu',
  EMERGENCY: 'emergency',
  ISOLATION: 'isolation'
}

export const ICU_TYPES = {
  GENERAL_ICU: 'general_icu',
  CARDIAC_ICU: 'cardiac_icu',
  NICU: 'nicu',
  PEDIATRIC_ICU: 'pediatric_icu'
}

// ================================================
// HOSPITAL API FUNCTIONS
// ================================================

/**
 * Get all hospitals
 * @param {Object} filters - Optional filters
 * @returns {Promise<Array>} List of hospitals
 */
export const getHospitals = async (filters = {}) => {
  try {
    const response = await apiGet('/hospitals', { params: filters })
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch hospitals')
  }
}

/**
 * Get hospital by ID
 * @param {string} hospitalId - ID of hospital
 * @returns {Promise<Object>} Hospital details
 */
export const getHospitalById = async (hospitalId) => {
  try {
    const response = await apiGet(`/hospitals/${hospitalId}`)
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch hospital')
  }
}

/**
 * Get hospital status (beds, ICU, readiness)
 * @param {string} hospitalId - ID of hospital
 * @returns {Promise<Object>} Hospital status including bed availability
 */
export const getHospitalStatus = async (hospitalId) => {
  try {
    const response = await apiGet(`/hospitals/${hospitalId}/status`)
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch hospital status')
  }
}

/**
 * Update bed availability
 * @param {string} hospitalId - ID of hospital
 * @param {Object} bedData - Bed availability data {type: total, available, occupied}
 * @returns {Promise<Object>} Updated bed information
 */
export const updateBedAvailability = async (hospitalId, bedData) => {
  try {
    const response = await apiPut(
      `/hospitals/${hospitalId}/beds`,
      {
        ...bedData,
        updatedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to update bed availability')
  }
}

/**
 * Update ICU availability
 * @param {string} hospitalId - ID of hospital
 * @param {Object} icuData - ICU availability data {type: total, available, occupied}
 * @returns {Promise<Object>} Updated ICU information
 */
export const updateICUAvailability = async (hospitalId, icuData) => {
  try {
    const response = await apiPut(
      `/hospitals/${hospitalId}/icu`,
      {
        ...icuData,
        updatedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to update ICU availability')
  }
}

/**
 * Update hospital readiness status
 * @param {string} hospitalId - ID of hospital
 * @param {string} status - Readiness status (ready, limited, overloaded, closed)
 * @param {Object} metadata - Additional status metadata
 * @returns {Promise<Object>} Updated hospital readiness
 */
export const updateHospitalReadiness = async (hospitalId, status, metadata = {}) => {
  try {
    const response = await apiPut(
      `/hospitals/${hospitalId}/readiness`,
      {
        status,
        ...metadata,
        updatedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to update hospital readiness')
  }
}

/**
 * Send patient alert to hospital
 * @param {string} hospitalId - ID of hospital
 * @param {Object} alertData - Alert details {severity, type, description, eta}
 * @returns {Promise<Object>} Created alert
 */
export const sendPatientAlert = async (hospitalId, alertData) => {
  try {
    const response = await apiPost(
      `/hospitals/${hospitalId}/alerts`,
      {
        ...alertData,
        createdAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to send patient alert')
  }
}

/**
 * Update ambulance ETA to hospital
 * @param {string} hospitalId - ID of hospital
 * @param {Object} etaData - ETA details {ambulanceId, eta, patientInfo}
 * @returns {Promise<Object>} Updated ETA information
 */
export const updateAmbulanceETA = async (hospitalId, etaData) => {
  try {
    const response = await apiPost(
      `/hospitals/${hospitalId}/ambulance-eta`,
      {
        ...etaData,
        updatedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to update ambulance ETA')
  }
}

/**
 * Get hospital admission history
 * @param {string} hospitalId - ID of hospital
 * @param {Object} filters - Optional filters {startDate, endDate, limit}
 * @returns {Promise<Array>} List of admissions
 */
export const getAdmissionHistory = async (hospitalId, filters = {}) => {
  try {
    const response = await apiGet(
      `/hospitals/${hospitalId}/admissions`,
      { params: filters }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch admission history')
  }
}

/**
 * Get hospital alerts
 * @param {string} hospitalId - ID of hospital
 * @param {Object} filters - Optional filters {status, severity, limit}
 * @returns {Promise<Array>} List of alerts
 */
export const getHospitalAlerts = async (hospitalId, filters = {}) => {
  try {
    const response = await apiGet(
      `/hospitals/${hospitalId}/alerts`,
      { params: filters }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch hospital alerts')
  }
}

/**
 * Get bed capacity statistics
 * @param {string} hospitalId - ID of hospital
 * @returns {Promise<Object>} Bed statistics
 */
export const getBedStatistics = async (hospitalId) => {
  try {
    const response = await apiGet(`/hospitals/${hospitalId}/bed-statistics`)
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch bed statistics')
  }
}

export default {
  getHospitals,
  getHospitalById,
  getHospitalStatus,
  updateBedAvailability,
  updateICUAvailability,
  updateHospitalReadiness,
  sendPatientAlert,
  updateAmbulanceETA,
  getAdmissionHistory,
  getHospitalAlerts,
  getBedStatistics
}
