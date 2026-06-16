/**
 * ============================================
 * HOSPITAL SERVICE
 * ============================================
 * 
 * Service layer for hospital dashboard operations
 * Handles API calls and Socket.IO subscriptions
 * Provides formatting helpers and constants
 */

import { io } from 'socket.io-client';

// Initialize Socket.IO connection
const socket = io(process.env.REACT_APP_API_URL || 'http://localhost:5000', {
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionAttempts: 10
});

// ============================================
// CONSTANTS
// ============================================

export const HOSPITAL_STATUS = {
  READY: 'ready',
  LIMITED: 'limited',
  OVERLOADED: 'overloaded',
  CLOSED: 'closed'
};

export const BED_TYPES = {
  GENERAL: 'general',
  ICU: 'icu',
  EMERGENCY: 'emergency'
};

export const PATIENT_SEVERITY = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low'
};

export const INCIDENT_TYPES = {
  MEDICAL_EMERGENCY: 'medical_emergency',
  TRAUMA: 'trauma',
  BURNS: 'burns',
  DROWNING: 'drowning',
  CHOKING: 'choking',
  CARDIAC_ARREST: 'cardiac_arrest',
  STROKE: 'stroke',
  FRACTURE: 'fracture',
  POISONING: 'poisoning',
  ALLERGIC_REACTION: 'allergic_reaction'
};

export const READINESS_COLORS = {
  ready: '#10b981',      // green
  limited: '#f59e0b',    // amber
  overloaded: '#ef4444', // red
  closed: '#6b7280'      // gray
};

export const SEVERITY_COLORS = {
  critical: '#ef4444',   // red
  high: '#f97316',       // orange
  medium: '#f59e0b',     // amber
  low: '#84cc16'         // lime
};

export const INCIDENT_TYPE_ICONS = {
  medical_emergency: '🏥',
  trauma: '🤕',
  burns: '🔥',
  drowning: '💧',
  choking: '🚫',
  cardiac_arrest: '❤️',
  stroke: '🧠',
  fracture: '🦴',
  poisoning: '☠️',
  allergic_reaction: '⚠️'
};

// ============================================
// API CALLS
// ============================================

/**
 * Get hospital status (beds, ICU, readiness)
 */
export const getHospitalStatus = async (hospitalId) => {
  try {
    const response = await fetch(
      `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/v1/hospitals/${hospitalId}/status`,
      {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch hospital status');
    }

    const data = await response.json();
    return data.hospital;
  } catch (error) {
    console.error('Get hospital status error:', error);
    throw error;
  }
};

/**
 * Update bed availability
 */
export const updateBedAvailability = async (hospitalId, action, availableBeds = null) => {
  try {
    const body = { action };
    if (availableBeds !== null) {
      body.availableBeds = availableBeds;
    }

    const response = await fetch(
      `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/v1/hospitals/${hospitalId}/beds`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      }
    );

    if (!response.ok) {
      throw new Error('Failed to update bed availability');
    }

    const data = await response.json();
    return data.beds;
  } catch (error) {
    console.error('Update bed availability error:', error);
    throw error;
  }
};

/**
 * Update ICU availability
 */
export const updateICUAvailability = async (hospitalId, action, availableICUBeds = null) => {
  try {
    const body = { action };
    if (availableICUBeds !== null) {
      body.availableICUBeds = availableICUBeds;
    }

    const response = await fetch(
      `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/v1/hospitals/${hospitalId}/icu`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      }
    );

    if (!response.ok) {
      throw new Error('Failed to update ICU availability');
    }

    const data = await response.json();
    return data.icu;
  } catch (error) {
    console.error('Update ICU availability error:', error);
    throw error;
  }
};

/**
 * Update hospital readiness status
 */
export const updateReadinessStatus = async (hospitalId, status, reason = '') => {
  try {
    const response = await fetch(
      `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/v1/hospitals/${hospitalId}/readiness`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status, reason })
      }
    );

    if (!response.ok) {
      throw new Error('Failed to update readiness status');
    }

    const data = await response.json();
    return data.readiness;
  } catch (error) {
    console.error('Update readiness status error:', error);
    throw error;
  }
};

/**
 * Get all hospitals
 */
export const getAllHospitals = async () => {
  try {
    const response = await fetch(
      `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/v1/hospitals`,
      {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch hospitals');
    }

    const data = await response.json();
    return data.hospitals || [];
  } catch (error) {
    console.error('Get hospitals error:', error);
    throw error;
  }
};

// ============================================
// SOCKET.IO SUBSCRIPTIONS
// ============================================

/**
 * Subscribe to pre-arrival patient alerts
 */
export const subscribeToPreArrivalAlerts = (hospitalId, callback) => {
  socket.on(`hospital:${hospitalId}:patient-alert`, (data) => {
    callback(data);
  });

  return () => {
    socket.off(`hospital:${hospitalId}:patient-alert`);
  };
};

/**
 * Subscribe to ambulance ETA updates
 */
export const subscribeToAmbulanceETA = (hospitalId, callback) => {
  socket.on(`hospital:${hospitalId}:ambulance-eta`, (data) => {
    callback(data);
  });

  return () => {
    socket.off(`hospital:${hospitalId}:ambulance-eta`);
  };
};

/**
 * Subscribe to bed availability updates
 */
export const subscribeToBedUpdates = (hospitalId, callback) => {
  socket.on(`hospital:${hospitalId}:beds`, (data) => {
    callback(data);
  });

  return () => {
    socket.off(`hospital:${hospitalId}:beds`);
  };
};

/**
 * Subscribe to ICU availability updates
 */
export const subscribeToICUUpdates = (hospitalId, callback) => {
  socket.on(`hospital:${hospitalId}:icu`, (data) => {
    callback(data);
  });

  return () => {
    socket.off(`hospital:${hospitalId}:icu`);
  };
};

/**
 * Subscribe to hospital readiness updates
 */
export const subscribeToReadinessUpdates = (hospitalId, callback) => {
  socket.on(`hospital:${hospitalId}:readiness`, (data) => {
    callback(data);
  });

  return () => {
    socket.off(`hospital:${hospitalId}:readiness`);
  };
};

/**
 * Subscribe to all hospital updates
 */
export const subscribeToAllHospitalUpdates = (hospitalId, callbacks) => {
  const unsubscribers = [];

  if (callbacks.onPatientAlert) {
    unsubscribers.push(subscribeToPreArrivalAlerts(hospitalId, callbacks.onPatientAlert));
  }

  if (callbacks.onETA) {
    unsubscribers.push(subscribeToAmbulanceETA(hospitalId, callbacks.onETA));
  }

  if (callbacks.onBeds) {
    unsubscribers.push(subscribeToBedUpdates(hospitalId, callbacks.onBeds));
  }

  if (callbacks.onICU) {
    unsubscribers.push(subscribeToICUUpdates(hospitalId, callbacks.onICU));
  }

  if (callbacks.onReadiness) {
    unsubscribers.push(subscribeToReadinessUpdates(hospitalId, callbacks.onReadiness));
  }

  // Return unsubscribe function
  return () => {
    unsubscribers.forEach(unsub => unsub && unsub());
  };
};

/**
 * Unsubscribe from all hospital updates
 */
export const unsubscribeFromAllHospitalUpdates = (hospitalId) => {
  socket.off(`hospital:${hospitalId}:patient-alert`);
  socket.off(`hospital:${hospitalId}:ambulance-eta`);
  socket.off(`hospital:${hospitalId}:beds`);
  socket.off(`hospital:${hospitalId}:icu`);
  socket.off(`hospital:${hospitalId}:readiness`);
};

// ============================================
// FORMATTING HELPERS
// ============================================

/**
 * Get status color
 */
export const getStatusColor = (status) => {
  return READINESS_COLORS[status] || '#6b7280';
};

/**
 * Get severity color
 */
export const getSeverityColor = (severity) => {
  return SEVERITY_COLORS[severity] || '#6b7280';
};

/**
 * Get incident type icon
 */
export const getIncidentTypeIcon = (type) => {
  return INCIDENT_TYPE_ICONS[type] || '❓';
};

/**
 * Get incident type label
 */
export const getIncidentTypeLabel = (type) => {
  const labels = {
    medical_emergency: 'Medical Emergency',
    trauma: 'Trauma',
    burns: 'Burns',
    drowning: 'Drowning',
    choking: 'Choking',
    cardiac_arrest: 'Cardiac Arrest',
    stroke: 'Stroke',
    fracture: 'Fracture',
    poisoning: 'Poisoning',
    allergic_reaction: 'Allergic Reaction'
  };
  return labels[type] || 'Unknown';
};

/**
 * Get severity label
 */
export const getSeverityLabel = (severity) => {
  const labels = {
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low'
  };
  return labels[severity] || 'Unknown';
};

/**
 * Get readiness label
 */
export const getReadinessLabel = (status) => {
  const labels = {
    ready: 'Ready',
    limited: 'Limited Capacity',
    overloaded: 'Overloaded',
    closed: 'Closed'
  };
  return labels[status] || 'Unknown';
};

/**
 * Get occupancy status based on rate
 */
export const getOccupancyStatus = (occupancyRate) => {
  if (occupancyRate >= 90) return { status: 'critical', label: 'Critical', color: '#ef4444' };
  if (occupancyRate >= 75) return { status: 'warning', label: 'Warning', color: '#f59e0b' };
  if (occupancyRate >= 50) return { status: 'caution', label: 'Caution', color: '#f59e0b' };
  return { status: 'normal', label: 'Normal', color: '#10b981' };
};

/**
 * Format ETA time
 */
export const formatETATime = (minutes) => {
  if (minutes < 1) return '< 1 min';
  if (minutes === 1) return '1 min';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
};

/**
 * Format timestamp
 */
export const formatTimestamp = (timestamp) => {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

/**
 * Calculate occupancy percentage
 */
export const calculateOccupancy = (available, total) => {
  if (total === 0) return 0;
  const occupied = total - available;
  return ((occupied / total) * 100).toFixed(2);
};

/**
 * Validate bed count
 */
export const validateBedCount = (available, total) => {
  if (available < 0 || available > total) {
    throw new Error(`Available beds must be between 0 and ${total}`);
  }
  return true;
};

/**
 * Validate readiness status
 */
export const validateReadinessStatus = (status) => {
  const validStatuses = ['ready', 'limited', 'overloaded', 'closed'];
  if (!validStatuses.includes(status)) {
    throw new Error(`Invalid readiness status. Must be one of: ${validStatuses.join(', ')}`);
  }
  return true;
};

/**
 * Validate severity
 */
export const validateSeverity = (severity) => {
  const validSeverities = ['critical', 'high', 'medium', 'low'];
  if (!validSeverities.includes(severity)) {
    throw new Error(`Invalid severity. Must be one of: ${validSeverities.join(', ')}`);
  }
  return true;
};

export default {
  // Constants
  HOSPITAL_STATUS,
  BED_TYPES,
  PATIENT_SEVERITY,
  INCIDENT_TYPES,
  READINESS_COLORS,
  SEVERITY_COLORS,
  INCIDENT_TYPE_ICONS,

  // API calls
  getHospitalStatus,
  updateBedAvailability,
  updateICUAvailability,
  updateReadinessStatus,
  getAllHospitals,

  // Socket.IO
  subscribeToPreArrivalAlerts,
  subscribeToAmbulanceETA,
  subscribeToBedUpdates,
  subscribeToICUUpdates,
  subscribeToReadinessUpdates,
  subscribeToAllHospitalUpdates,
  unsubscribeFromAllHospitalUpdates,

  // Formatting
  getStatusColor,
  getSeverityColor,
  getIncidentTypeIcon,
  getIncidentTypeLabel,
  getSeverityLabel,
  getReadinessLabel,
  getOccupancyStatus,
  formatETATime,
  formatTimestamp,
  calculateOccupancy,
  validateBedCount,
  validateReadinessStatus,
  validateSeverity
};
