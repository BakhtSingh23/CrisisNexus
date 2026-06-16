/**
 * ================================================
 * DISPATCH API SERVICE
 * ================================================
 * 
 * Service layer for dispatch-related API operations
 * Handles dispatch creation, assignment, and status tracking
 */

import { apiGet, apiPost, apiPut } from './apiClient'

// ================================================
// DISPATCH CONSTANTS
// ================================================

export const DISPATCH_STATUS = {
  CREATED: 'created',
  ASSIGNED: 'assigned',
  DISPATCHED: 'dispatched',
  EN_ROUTE: 'en-route',
  ON_SCENE: 'on-scene',
  TRANSPORT: 'transport',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  FAILED: 'failed'
}

export const DISPATCH_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
  EMERGENCY: 'emergency'
}

export const DISPATCH_TYPE = {
  INCIDENT_RESPONSE: 'incident-response',
  INTER_HOSPITAL_TRANSFER: 'inter-hospital-transfer',
  PATIENT_PICKUP: 'patient-pickup',
  STANDBY: 'standby',
  TRAINING: 'training'
}

// ================================================
// DISPATCH API FUNCTIONS
// ================================================

/**
 * Get all dispatches
 * @param {Object} filters - Optional filters {status, priority, type}
 * @returns {Promise<Array>} List of dispatches
 */
export const getDispatches = async (filters = {}) => {
  try {
    const response = await apiGet('/dispatches', { params: filters })
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch dispatches')
  }
}

/**
 * Get dispatch by ID
 * @param {string} dispatchId - ID of dispatch
 * @returns {Promise<Object>} Dispatch details
 */
export const getDispatchById = async (dispatchId) => {
  try {
    const response = await apiGet(`/dispatches/${dispatchId}`)
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch dispatch')
  }
}

/**
 * Create new dispatch
 * @param {Object} dispatchData - Dispatch details
 * @returns {Promise<Object>} Created dispatch
 */
export const createDispatch = async (dispatchData) => {
  try {
    const response = await apiPost('/dispatches', {
      ...dispatchData,
      status: DISPATCH_STATUS.CREATED,
      createdAt: new Date().toISOString()
    })
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to create dispatch')
  }
}

/**
 * Update dispatch status
 * @param {string} dispatchId - ID of dispatch
 * @param {string} status - New status
 * @param {Object} updateData - Additional update data
 * @returns {Promise<Object>} Updated dispatch
 */
export const updateDispatchStatus = async (dispatchId, status, updateData = {}) => {
  try {
    const response = await apiPut(
      `/dispatches/${dispatchId}/status`,
      {
        status,
        ...updateData,
        updatedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to update dispatch status')
  }
}

/**
 * Assign ambulance to dispatch
 * @param {string} dispatchId - ID of dispatch
 * @param {string} ambulanceId - ID of ambulance
 * @param {Object} assignmentData - Assignment details
 * @returns {Promise<Object>} Updated dispatch
 */
export const assignAmbulanceToDispatch = async (
  dispatchId,
  ambulanceId,
  assignmentData = {}
) => {
  try {
    const response = await apiPost(
      `/dispatches/${dispatchId}/assign-ambulance`,
      {
        ambulanceId,
        ...assignmentData,
        assignedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to assign ambulance')
  }
}

/**
 * Reassign ambulance for dispatch
 * @param {string} dispatchId - ID of dispatch
 * @param {string} ambulanceId - ID of new ambulance
 * @param {string} reason - Reason for reassignment
 * @returns {Promise<Object>} Updated dispatch
 */
export const reassignAmbulance = async (dispatchId, ambulanceId, reason = '') => {
  try {
    const response = await apiPut(
      `/dispatches/${dispatchId}/reassign-ambulance`,
      {
        ambulanceId,
        reason,
        reassignedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to reassign ambulance')
  }
}

/**
 * Cancel dispatch
 * @param {string} dispatchId - ID of dispatch
 * @param {string} reason - Reason for cancellation
 * @returns {Promise<Object>} Updated dispatch
 */
export const cancelDispatch = async (dispatchId, reason = '') => {
  try {
    const response = await apiPut(
      `/dispatches/${dispatchId}/cancel`,
      {
        reason,
        cancelledAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to cancel dispatch')
  }
}

/**
 * Mark dispatch as delivered
 * @param {string} dispatchId - ID of dispatch
 * @param {Object} deliveryData - Delivery details {deliveredAt, notes, outcome}
 * @returns {Promise<Object>} Updated dispatch
 */
export const markDispatchDelivered = async (dispatchId, deliveryData = {}) => {
  try {
    const response = await apiPost(
      `/dispatches/${dispatchId}/delivered`,
      {
        ...deliveryData,
        deliveredAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to mark dispatch as delivered')
  }
}

/**
 * Get dispatch route
 * @param {string} dispatchId - ID of dispatch
 * @returns {Promise<Object>} Route information
 */
export const getDispatchRoute = async (dispatchId) => {
  try {
    const response = await apiGet(`/dispatches/${dispatchId}/route`)
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch dispatch route')
  }
}

/**
 * Update dispatch route
 * @param {string} dispatchId - ID of dispatch
 * @param {Object} routeData - Route details {waypoints, destination}
 * @returns {Promise<Object>} Updated route
 */
export const updateDispatchRoute = async (dispatchId, routeData) => {
  try {
    const response = await apiPut(
      `/dispatches/${dispatchId}/route`,
      {
        ...routeData,
        updatedAt: new Date().toISOString()
      }
    )
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to update dispatch route')
  }
}

/**
 * Get dispatch history
 * @param {Object} filters - Optional filters {startDate, endDate, status, limit}
 * @returns {Promise<Array>} List of historical dispatches
 */
export const getDispatchHistory = async (filters = {}) => {
  try {
    const response = await apiGet('/dispatches/history', { params: filters })
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch dispatch history')
  }
}

/**
 * Get dispatch statistics
 * @param {Object} filters - Optional filters {startDate, endDate, zone}
 * @returns {Promise<Object>} Dispatch statistics
 */
export const getDispatchStatistics = async (filters = {}) => {
  try {
    const response = await apiGet('/dispatches/statistics', { params: filters })
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch dispatch statistics')
  }
}

/**
 * Get active dispatches count
 * @returns {Promise<Object>} Active dispatch count
 */
export const getActiveDispatchCount = async () => {
  try {
    const response = await apiGet('/dispatches/active/count')
    return response.data
  } catch (error) {
    throw new Error(error.userMessage || 'Failed to fetch active dispatch count')
  }
}

export default {
  getDispatches,
  getDispatchById,
  createDispatch,
  updateDispatchStatus,
  assignAmbulanceToDispatch,
  reassignAmbulance,
  cancelDispatch,
  markDispatchDelivered,
  getDispatchRoute,
  updateDispatchRoute,
  getDispatchHistory,
  getDispatchStatistics,
  getActiveDispatchCount
}
