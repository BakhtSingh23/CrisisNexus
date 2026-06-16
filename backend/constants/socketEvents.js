/**
 * ============================================
 * SOCKET.IO EVENT NAMES
 * ============================================
 * 
 * Centralized module for all Socket.IO event names
 * Import this file wherever you emit or listen to events
 * 
 * Usage:
 *   const EVENTS = require('./constants/socketEvents');
 *   io.emit(EVENTS.INCIDENT.CREATED, data);
 */

const SOCKET_EVENTS = {
  
  // ============================================
  // CONNECTION EVENTS
  // ============================================
  CONNECTION: {
    CONNECTED: 'connected',
    DISCONNECTED: 'disconnect',
    ERROR: 'connect_error',
    USER_JOINED: 'user_joined',
    USER_LEFT: 'user_left'
  },

  // ============================================
  // ROOM EVENTS
  // ============================================
  ROOM: {
    JOIN_INCIDENT: 'join_incident',
    LEAVE_INCIDENT: 'leave_incident',
    INCIDENT_JOINED: 'incident_joined',
    INCIDENT_LEFT: 'incident_left',
    JOIN_DISPATCH: 'join_dispatch',
    LEAVE_DISPATCH: 'leave_dispatch',
    DISPATCH_JOINED: 'dispatch_joined',
    DISPATCH_LEFT: 'dispatch_left',
    JOIN_AMBULANCE: 'join_ambulance',
    LEAVE_AMBULANCE: 'leave_ambulance',
    JOIN_HOSPITAL: 'join_hospital',
    LEAVE_HOSPITAL: 'leave_hospital'
  },

  // ============================================
  // INCIDENT EVENTS
  // ============================================
  INCIDENT: {
    // Creation and updates
    CREATED: 'incident_created',
    UPDATED: 'incident_updated',
    DELETED: 'incident_deleted',
    
    // Status changes
    STATUS_CHANGED: 'incident_status_changed',
    VERIFIED: 'incident_verified',
    DISPATCHED: 'incident_dispatched',
    IN_PROGRESS: 'incident_in_progress',
    COMPLETED: 'incident_completed',
    CANCELLED: 'incident_cancelled',
    
    // Additional updates
    NOTE_ADDED: 'incident_note_added',
    IMAGE_UPLOADED: 'incident_image_uploaded',
    SEVERITY_CHANGED: 'incident_severity_changed',
    ASSIGNED_TO_AMBULANCE: 'incident_assigned_to_ambulance',
    ASSIGNED_TO_PARAMEDIC: 'incident_assigned_to_paramedic'
  },

  // ============================================
  // DISPATCH EVENTS
  // ============================================
  DISPATCH: {
    // Lifecycle
    CREATED: 'dispatch_created',
    UPDATED: 'dispatch_updated',
    CANCELLED: 'dispatch_cancelled',
    COMPLETED: 'dispatch_completed',
    
    // Status updates
    STATUS_UPDATED: 'dispatch_status_updated',
    ACKNOWLEDGED: 'dispatch_acknowledged',
    ENROUTE: 'dispatch_enroute',
    ARRIVED_AT_SCENE: 'dispatch_arrived_at_scene',
    DEPARTED_TO_HOSPITAL: 'dispatch_departed_to_hospital',
    ARRIVED_AT_HOSPITAL: 'dispatch_arrived_at_hospital',
    
    // Assignments
    AMBULANCE_ASSIGNED: 'dispatch_ambulance_assigned',
    AMBULANCE_REASSIGNED: 'dispatch_ambulance_reassigned',
    HOSPITAL_ASSIGNED: 'dispatch_hospital_assigned',
    PARAMEDIC_ASSIGNED: 'dispatch_paramedic_assigned',
    
    // Communication and treatment
    COMMUNICATION_ADDED: 'dispatch_communication_added',
    TREATMENT_LOGGED: 'dispatch_treatment_logged',
    
    // Metrics
    ETA_UPDATED: 'dispatch_eta_updated',
    ROUTE_UPDATED: 'dispatch_route_updated'
  },

  // ============================================
  // AMBULANCE EVENTS
  // ============================================
  AMBULANCE: {
    // Creation and updates
    CREATED: 'ambulance_created',
    UPDATED: 'ambulance_updated',
    DELETED: 'ambulance_deleted',
    
    // Location tracking
    LOCATION_UPDATED: 'ambulance_location_updated',
    LOCATION_STREAMING: 'ambulance_location_streaming',
    
    // Availability
    AVAILABILITY_CHANGED: 'ambulance_availability_changed',
    AVAILABLE: 'ambulance_available',
    BUSY: 'ambulance_busy',
    OFFLINE: 'ambulance_offline',
    MAINTENANCE: 'ambulance_maintenance',
    
    // Assignment
    ASSIGNED_TO_INCIDENT: 'ambulance_assigned_to_incident',
    ASSIGNMENT_COMPLETED: 'ambulance_assignment_completed',
    
    // Equipment and status
    EQUIPMENT_UPDATED: 'ambulance_equipment_updated',
    FUEL_LEVEL_UPDATED: 'ambulance_fuel_level_updated',
    CREW_UPDATED: 'ambulance_crew_updated',
    
    // Emergency
    DISTRESS_SIGNAL: 'ambulance_distress_signal',
    EMERGENCY_STOP: 'ambulance_emergency_stop'
  },

  // ============================================
  // HOSPITAL EVENTS
  // ============================================
  HOSPITAL: {
    // Creation and updates
    CREATED: 'hospital_created',
    UPDATED: 'hospital_updated',
    DELETED: 'hospital_deleted',
    
    // Bed availability
    BEDS_UPDATED: 'hospital_beds_updated',
    ICU_BEDS_UPDATED: 'hospital_icu_beds_updated',
    BED_ADMITTED: 'hospital_bed_admitted',
    BED_DISCHARGED: 'hospital_bed_discharged',
    
    // Readiness status
    READINESS_CHANGED: 'hospital_readiness_changed',
    READY: 'hospital_ready',
    LIMITED: 'hospital_limited',
    OVERLOADED: 'hospital_overloaded',
    CLOSED: 'hospital_closed',
    
    // Pre-arrival
    PRE_ARRIVAL_ALERT: 'hospital_pre_arrival_alert',
    PRE_ARRIVAL_ACKNOWLEDGED: 'hospital_pre_arrival_acknowledged',
    
    // Waiting times
    WAITING_TIME_UPDATED: 'hospital_waiting_time_updated',
    
    // Departments
    DEPARTMENT_STATUS_CHANGED: 'hospital_department_status_changed',
    SPECIALTY_AVAILABILITY_CHANGED: 'hospital_specialty_availability_changed',
    
    // Emergency
    EMERGENCY_DECLARED: 'hospital_emergency_declared',
    EMERGENCY_CLEARED: 'hospital_emergency_cleared'
  },

  // ============================================
  // USER EVENTS
  // ============================================
  USER: {
    // Profile
    PROFILE_UPDATED: 'user_profile_updated',
    STATUS_CHANGED: 'user_status_changed',
    
    // Authentication
    LOGGED_IN: 'user_logged_in',
    LOGGED_OUT: 'user_logged_out',
    SESSION_EXPIRED: 'user_session_expired'
  },

  // ============================================
  // NOTIFICATION EVENTS
  // ============================================
  NOTIFICATION: {
    // Generic notifications
    NOTIFICATION: 'notification',
    URGENT_NOTIFICATION: 'urgent_notification',
    
    // Alerts
    EMERGENCY_ALERT: 'emergency_alert',
    SYSTEM_ALERT: 'system_alert',
    WARNING: 'warning',
    INFO: 'info',
    
    // Broadcast
    BROADCAST: 'broadcast',
    ANNOUNCEMENT: 'announcement'
  },

  // ============================================
  // SYSTEM EVENTS
  // ============================================
  SYSTEM: {
    // Server status
    SERVER_STATUS: 'server_status',
    MAINTENANCE_MODE: 'maintenance_mode',
    
    // Updates
    SYSTEM_UPDATE: 'system_update',
    DATABASE_SYNC: 'database_sync',
    
    // Errors
    ERROR: 'error',
    WARNING: 'warning'
  }
};

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get all event names as an array
 * Useful for logging or debugging
 */
const getAllEvents = () => {
  const events = [];
  
  const extractEvents = (obj, prefix = '') => {
    Object.entries(obj).forEach(([key, value]) => {
      if (typeof value === 'string') {
        events.push(value);
      } else if (typeof value === 'object') {
        extractEvents(value, `${prefix}${key}.`);
      }
    });
  };
  
  extractEvents(SOCKET_EVENTS);
  return events;
};

/**
 * Validate if event name exists
 */
const isValidEvent = (eventName) => {
  const allEvents = getAllEvents();
  return allEvents.includes(eventName);
};

/**
 * Get event category
 */
const getEventCategory = (eventName) => {
  for (const [category, events] of Object.entries(SOCKET_EVENTS)) {
    if (typeof events === 'object') {
      for (const value of Object.values(events)) {
        if (value === eventName) {
          return category;
        }
      }
    }
  }
  return null;
};

// ============================================
// EXPORTS
// ============================================

module.exports = SOCKET_EVENTS;
module.exports.getAllEvents = getAllEvents;
module.exports.isValidEvent = isValidEvent;
module.exports.getEventCategory = getEventCategory;