/**
 * Authority Service
 * Handles all authority-specific API calls and real-time updates
 */

import api from './api';

// ==========================================
// INCIDENT MANAGEMENT APIs
// ==========================================

/**
 * Get all incidents (authority view)
 * Returns list with filtering and pagination
 */
export const getAllIncidents = async (filters = {}) => {
  try {
    const {
      status = '',
      severity = '',
      type = '',
      search = '',
      sortBy = 'createdAt',
      order = 'desc',
      limit = 50,
      page = 1
    } = filters;

    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (severity) params.append('severity', severity);
    if (type) params.append('type', type);
    if (search) params.append('search', search);
    params.append('sortBy', sortBy);
    params.append('order', order);
    params.append('limit', limit);
    params.append('page', page);

    const response = await api.get(`/incidents?${params.toString()}`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch incidents');
  }
};

/**
 * Get incident by ID with full details
 */
export const getIncidentDetails = async (incidentId) => {
  try {
    const response = await api.get(`/incidents/${incidentId}`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch incident details');
  }
};

/**
 * Verify incident (authority action)
 */
export const verifyIncident = async (incidentId, verificationData) => {
  try {
    const response = await api.put(`/incidents/${incidentId}/verify`, {
      priority: verificationData.priority, // high, medium, low
      notes: verificationData.notes,
      estimatedResponse: verificationData.estimatedResponse
    });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to verify incident');
  }
};

/**
 * Update incident status
 */
export const updateIncidentStatus = async (incidentId, newStatus, notes = '') => {
  try {
    const response = await api.put(`/incidents/${incidentId}/status`, {
      status: newStatus,
      notes: notes
    });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to update incident status');
  }
};

/**
 * Assign priority to incident
 */
export const assignPriority = async (incidentId, priority) => {
  try {
    const response = await api.put(`/incidents/${incidentId}/priority`, {
      priority: priority
    });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to assign priority');
  }
};

// ==========================================
// AMBULANCE MANAGEMENT APIs
// ==========================================

/**
 * Get available ambulances
 */
export const getAvailableAmbulances = async () => {
  try {
    const response = await api.get('/ambulances/available');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch available ambulances');
  }
};

/**
 * Dispatch ambulance to incident
 */
export const dispatchAmbulance = async (incidentId, ambulanceId, dispatchData = {}) => {
  try {
    const response = await api.post(`/incidents/${incidentId}/dispatch`, {
      ambulanceId: ambulanceId,
      estimatedArrival: dispatchData.estimatedArrival,
      notes: dispatchData.notes,
      paramedicsRequired: dispatchData.paramedicsRequired
    });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to dispatch ambulance');
  }
};

/**
 * Get dispatch details for an incident
 */
export const getDispatchDetails = async (incidentId) => {
  try {
    const response = await api.get(`/incidents/${incidentId}/dispatch`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch dispatch details');
  }
};

/**
 * Update ambulance status on an incident
 */
export const updateAmbulanceStatus = async (incidentId, ambulanceId, status) => {
  try {
    const response = await api.put(`/incidents/${incidentId}/ambulance/${ambulanceId}/status`, {
      status: status // dispatched, arrived, onScene, enRoute, atHospital
    });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to update ambulance status');
  }
};

// ==========================================
// INCIDENT STATISTICS APIs
// ==========================================

/**
 * Get incident statistics for dashboard
 */
export const getIncidentStats = async () => {
  try {
    const response = await api.get('/incidents/stats/overview');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch statistics');
  }
};

/**
 * Get incidents by status
 */
export const getIncidentsByStatus = async () => {
  try {
    const response = await api.get('/incidents/stats/by-status');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch status breakdown');
  }
};

/**
 * Get incidents by severity
 */
export const getIncidentsBySeverity = async () => {
  try {
    const response = await api.get('/incidents/stats/by-severity');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch severity breakdown');
  }
};

// ==========================================
// VALIDATION HELPERS
// ==========================================

export const validatePriority = (priority) => {
  const validPriorities = ['critical', 'high', 'medium', 'low'];
  return validPriorities.includes(priority);
};

export const validateIncidentStatus = (status) => {
  const validStatuses = ['reported', 'verified', 'dispatched', 'in_progress', 'completed', 'cancelled'];
  return validStatuses.includes(status);
};

export const validateAmbulanceStatus = (status) => {
  const validStatuses = ['dispatched', 'arrived', 'onScene', 'enRoute', 'atHospital'];
  return validStatuses.includes(status);
};

// ==========================================
// FORMATTING HELPERS
// ==========================================

export const formatIncident = (incident) => {
  return {
    ...incident,
    createdAt: new Date(incident.createdAt).toLocaleString(),
    updatedAt: new Date(incident.updatedAt).toLocaleString(),
    verifiedAt: incident.verifiedAt ? new Date(incident.verifiedAt).toLocaleString() : null,
    dispatchedAt: incident.dispatchedAt ? new Date(incident.dispatchedAt).toLocaleString() : null
  };
};

export const getStatusColor = (status) => {
  const colors = {
    reported: '#FFA500',
    verified: '#1E90FF',
    dispatched: '#FF4500',
    in_progress: '#FFD700',
    completed: '#32CD32',
    cancelled: '#808080'
  };
  return colors[status] || '#999999';
};

export const getSeverityColor = (severity) => {
  const colors = {
    critical: '#FF0000',
    high: '#FF4500',
    medium: '#FFA500',
    low: '#FFD700'
  };
  return colors[severity] || '#999999';
};

export const getIncidentTypeLabel = (type) => {
  const labels = {
    medical_emergency: '🏥 Medical Emergency',
    road_accident: '🚗 Road Accident',
    fire: '🔥 Fire',
    natural_disaster: '⛈️ Natural Disaster',
    violence_crime: '⚠️ Violence/Crime',
    drowning: '🌊 Drowning',
    cardiac_arrest: '❤️ Cardiac Arrest',
    choking: '🫀 Choking',
    poisoning: '☠️ Poisoning',
    other: '❓ Other'
  };
  return labels[type] || type;
};

export const getStatusLabel = (status) => {
  const labels = {
    reported: 'Reported',
    verified: 'Verified',
    dispatched: 'Dispatched',
    in_progress: 'In Progress',
    completed: 'Completed',
    cancelled: 'Cancelled'
  };
  return labels[status] || status;
};

export const getPriorityLabel = (priority) => {
  const labels = {
    critical: '🔴 Critical',
    high: '🟠 High',
    medium: '🟡 Medium',
    low: '🟢 Low'
  };
  return labels[priority] || priority;
};

// ==========================================
// SOCKET.IO INTEGRATION
// ==========================================

export const subscribeToAllIncidents = (socket, callback) => {
  if (!socket) return;

  // Listen for new incidents
  socket.on('incident:new', (incident) => {
    callback({
      type: 'new',
      incident: incident
    });
  });

  // Listen for incident updates
  socket.on('incident:updated', (data) => {
    callback({
      type: 'updated',
      incident: data
    });
  });

  // Listen for status changes
  socket.on('incident:status', (data) => {
    callback({
      type: 'status_changed',
      incidentId: data.incidentId,
      status: data.status,
      timestamp: data.timestamp
    });
  });

  // Listen for ambulance updates
  socket.on('incident:ambulance', (data) => {
    callback({
      type: 'ambulance_updated',
      incidentId: data.incidentId,
      ambulance: data
    });
  });

  // Listen for location updates
  socket.on('incident:location', (data) => {
    callback({
      type: 'location_updated',
      incidentId: data.incidentId,
      location: data
    });
  });
};

export const unsubscribeFromIncidents = (socket) => {
  if (!socket) return;
  socket.off('incident:new');
  socket.off('incident:updated');
  socket.off('incident:status');
  socket.off('incident:ambulance');
  socket.off('incident:location');
};

// ==========================================
// CONSTANTS
// ==========================================

export const INCIDENT_TYPES = [
  { value: 'medical_emergency', label: '🏥 Medical Emergency' },
  { value: 'road_accident', label: '🚗 Road Accident' },
  { value: 'fire', label: '🔥 Fire' },
  { value: 'natural_disaster', label: '⛈️ Natural Disaster' },
  { value: 'violence_crime', label: '⚠️ Violence/Crime' },
  { value: 'drowning', label: '🌊 Drowning' },
  { value: 'cardiac_arrest', label: '❤️ Cardiac Arrest' },
  { value: 'choking', label: '🫀 Choking' },
  { value: 'poisoning', label: '☠️ Poisoning' },
  { value: 'other', label: '❓ Other' }
];

export const INCIDENT_SEVERITY = [
  { value: 'critical', label: '🔴 Critical', color: '#FF0000' },
  { value: 'high', label: '🟠 High', color: '#FF4500' },
  { value: 'medium', label: '🟡 Medium', color: '#FFA500' },
  { value: 'low', label: '🟢 Low', color: '#FFD700' }
];

export const INCIDENT_STATUS = [
  { value: 'reported', label: 'Reported' },
  { value: 'verified', label: 'Verified' },
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' }
];

export const AMBULANCE_STATUS = [
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'arrived', label: 'Arrived' },
  { value: 'onScene', label: 'On Scene' },
  { value: 'enRoute', label: 'En Route' },
  { value: 'atHospital', label: 'At Hospital' }
];

export const PRIORITY_LEVELS = [
  { value: 'critical', label: '🔴 Critical', color: '#FF0000' },
  { value: 'high', label: '🟠 High', color: '#FF4500' },
  { value: 'medium', label: '🟡 Medium', color: '#FFA500' },
  { value: 'low', label: '🟢 Low', color: '#FFD700' }
];

export default {
  // Incident APIs
  getAllIncidents,
  getIncidentDetails,
  verifyIncident,
  updateIncidentStatus,
  assignPriority,

  // Ambulance APIs
  getAvailableAmbulances,
  dispatchAmbulance,
  getDispatchDetails,
  updateAmbulanceStatus,

  // Statistics
  getIncidentStats,
  getIncidentsByStatus,
  getIncidentsBySeverity,

  // Validation
  validatePriority,
  validateIncidentStatus,
  validateAmbulanceStatus,

  // Formatting
  formatIncident,
  getStatusColor,
  getSeverityColor,
  getIncidentTypeLabel,
  getStatusLabel,
  getPriorityLabel,

  // Socket.IO
  subscribeToAllIncidents,
  unsubscribeFromIncidents,

  // Constants
  INCIDENT_TYPES,
  INCIDENT_SEVERITY,
  INCIDENT_STATUS,
  AMBULANCE_STATUS,
  PRIORITY_LEVELS
};
