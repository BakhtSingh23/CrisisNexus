/**
 * ============================================
 * SOCKET.IO EMITTER UTILITY
 * ============================================
 * 
 * Safe utility for emitting Socket.IO events from controllers
 * Handles cases where Socket.IO instance may not be available
 * Controllers should use this instead of directly accessing io
 */

const EVENTS = require('../constants/socketEvents');

// Store io instance globally (set by server on startup)
let ioInstance = null;

/**
 * Initialize the Socket.IO instance
 * Called from server.js after Socket.IO is set up
 */
const setIOInstance = (io) => {
  ioInstance = io;
  console.log('✅ Socket.IO emitter utility initialized');
};

/**
 * Get the current Socket.IO instance
 */
const getIOInstance = () => {
  if (!ioInstance) {
    console.warn('⚠️  Socket.IO instance not initialized. Events will not be emitted.');
  }
  return ioInstance;
};

/**
 * Emit event to all connected clients
 */
const emitToAll = (eventName, data) => {
  const io = getIOInstance();
  if (io) {
    io.emit(eventName, data);
  }
};

/**
 * Emit event to a specific room
 */
const emitToRoom = (roomName, eventName, data) => {
  const io = getIOInstance();
  if (io) {
    io.to(roomName).emit(eventName, data);
  }
};

/**
 * Emit event to multiple rooms
 */
const emitToRooms = (roomNames, eventName, data) => {
  const io = getIOInstance();
  if (io && Array.isArray(roomNames)) {
    roomNames.forEach(roomName => {
      io.to(roomName).emit(eventName, data);
    });
  }
};

/**
 * Emit event to specific socket/user
 */
const emitToUser = (userId, eventName, data) => {
  const io = getIOInstance();
  if (io) {
    io.to(`user_${userId}`).emit(eventName, data);
  }
};

/**
 * Emit incident created event to authority dashboards
 * @param {Object} incident - The incident document
 */
const emitIncidentCreated = (incident) => {
  const io = getIOInstance();
  if (io) {
    // Emit to all connected users (authorities, paramedics, etc.)
    io.emit(EVENTS.INCIDENT.CREATED, {
      id: incident._id,
      incidentType: incident.incidentType,
      severityLevel: incident.severityLevel,
      location: incident.location,
      description: incident.description,
      victimCount: incident.victimCount,
      status: incident.status,
      reportedBy: incident.reportedBy,
      images: incident.images,
      createdAt: incident.createdAt,
      timestamp: Date.now()
    });
    
    console.log(`📡 Incident created event emitted: ${incident._id}`);
  }
};

/**
 * Emit incident verified event to all relevant clients
 * @param {Object} incident - The incident document
 */
const emitIncidentVerified = (incident) => {
  const io = getIOInstance();
  if (io) {
    io.emit(EVENTS.INCIDENT.VERIFIED, {
      id: incident._id,
      status: incident.status,
      verifiedBy: incident.verifiedBy,
      verifiedAt: incident.verifiedAt,
      incidentType: incident.incidentType,
      severityLevel: incident.severityLevel,
      location: incident.location,
      timestamp: Date.now()
    });
    
    console.log(`📡 Incident verified event emitted: ${incident._id}`);
  }
};

/**
 * Emit ambulance assigned event to ambulance, authority, and hospital
 * @param {Object} ambulance - The ambulance document
 * @param {Object} incident - The incident document
 * @param {Object} hospital - The destination hospital document (optional)
 */
const emitAmbulanceAssigned = (ambulance, incident, hospital = null) => {
  const io = getIOInstance();
  if (io) {
    const eventData = {
      ambulanceId: ambulance._id,
      ambulanceIdentifier: ambulance.vehicleIdentifier,
      incidentId: incident._id,
      incidentType: incident.incidentType,
      incidentLocation: incident.location,
      severityLevel: incident.severityLevel,
      assignedParamedic: ambulance.assignedParamedic,
      timestamp: Date.now()
    };

    // Emit to the assigned ambulance crew
    io.to(`ambulance_${ambulance._id}`).emit(EVENTS.AMBULANCE.ASSIGNED_TO_INCIDENT, eventData);
    
    // Emit to all authorities
    io.to('authority_dashboard').emit(EVENTS.AMBULANCE.ASSIGNED_TO_INCIDENT, eventData);
    
    // Emit to destination hospital (if available)
    if (hospital) {
      io.to(`hospital_${hospital._id}`).emit(EVENTS.DISPATCH.AMBULANCE_ASSIGNED, {
        ...eventData,
        hospitalId: hospital._id,
        hospitalName: hospital.name
      });
    }
    
    console.log(`📡 Ambulance assigned event emitted: ${ambulance._id} to incident ${incident._id}`);
  }
};

/**
 * Emit hospital readiness status change event
 * @param {Object} hospital - The hospital document
 */
const emitHospitalReadinessChanged = (hospital) => {
  const io = getIOInstance();
  if (io) {
    const eventData = {
      hospitalId: hospital._id,
      hospitalName: hospital.name,
      readinessStatus: hospital.readinessStatus,
      availableBeds: hospital.availableBeds,
      totalBeds: hospital.totalBeds,
      icuBeds: hospital.icuBeds,
      location: hospital.location,
      timestamp: Date.now()
    };

    // Emit to authorities
    io.to('authority_dashboard').emit(EVENTS.HOSPITAL.READINESS_CHANGED, eventData);
    
    // Emit to paramedics (ambulance crews)
    io.to('paramedic_network').emit(EVENTS.HOSPITAL.READINESS_CHANGED, eventData);
    
    // Emit to hospital staff
    io.to(`hospital_${hospital._id}`).emit(EVENTS.HOSPITAL.READINESS_CHANGED, eventData);
    
    console.log(`📡 Hospital readiness changed event emitted: ${hospital._id} - Status: ${hospital.readinessStatus}`);
  }
};

/**
 * Emit hospital bed availability change event
 * @param {Object} hospital - The hospital document
 */
const emitHospitalBedsUpdated = (hospital) => {
  const io = getIOInstance();
  if (io) {
    const eventData = {
      hospitalId: hospital._id,
      hospitalName: hospital.name,
      availableBeds: hospital.availableBeds,
      totalBeds: hospital.totalBeds,
      icuBedsAvailable: hospital.icuBeds.available,
      icuBedsTotal: hospital.icuBeds.total,
      occupancyRate: ((hospital.totalBeds - hospital.availableBeds) / hospital.totalBeds * 100).toFixed(2),
      timestamp: Date.now()
    };

    // Emit to authorities
    io.to('authority_dashboard').emit(EVENTS.HOSPITAL.BEDS_UPDATED, eventData);
    
    // Emit to paramedics
    io.to('paramedic_network').emit(EVENTS.HOSPITAL.BEDS_UPDATED, eventData);
    
    console.log(`📡 Hospital beds updated event emitted: ${hospital._id} - Available: ${hospital.availableBeds}/${hospital.totalBeds}`);
  }
};

/**
 * Emit incident status changed event
 * @param {Object} incident - The incident document
 * @param {String} oldStatus - Previous status
 * @param {String} newStatus - New status
 */
const emitIncidentStatusChanged = (incident, oldStatus, newStatus) => {
  const io = getIOInstance();
  if (io) {
    io.emit(EVENTS.INCIDENT.STATUS_CHANGED, {
      id: incident._id,
      incidentType: incident.incidentType,
      severityLevel: incident.severityLevel,
      oldStatus,
      newStatus,
      location: incident.location,
      assignedAmbulance: incident.assignedAmbulance,
      timestamp: Date.now()
    });
    
    console.log(`📡 Incident status changed event emitted: ${incident._id} - ${oldStatus} → ${newStatus}`);
  }
};

/**
 * Emit ambulance availability changed event
 * @param {Object} ambulance - The ambulance document
 */
const emitAmbulanceAvailabilityChanged = (ambulance) => {
  const io = getIOInstance();
  if (io) {
    io.to('authority_dashboard').emit(EVENTS.AMBULANCE.AVAILABILITY_CHANGED, {
      ambulanceId: ambulance._id,
      vehicleIdentifier: ambulance.vehicleIdentifier,
      previousStatus: ambulance.previousAvailabilityStatus,
      currentStatus: ambulance.availabilityStatus,
      location: ambulance.currentLocation,
      timestamp: Date.now()
    });
    
    console.log(`📡 Ambulance availability changed event emitted: ${ambulance._id} - Status: ${ambulance.availabilityStatus}`);
  }
};

/**
 * Emit ambulance location update to all relevant viewers
 * Designed for frequent updates suitable for live map rendering
 * @param {Object} ambulance - The ambulance document
 * @param {Object} incident - The related incident (optional)
 * @param {Object} hospital - The destination hospital (optional)
 */
const emitAmbulanceLocationUpdate = (ambulance, incident = null, hospital = null) => {
  const io = getIOInstance();
  if (io) {
    const locationData = {
      ambulanceId: ambulance._id,
      vehicleIdentifier: ambulance.vehicleIdentifier,
      coordinates: ambulance.currentLocation.coordinates,
      longitude: ambulance.currentLocation.coordinates[0],
      latitude: ambulance.currentLocation.coordinates[1],
      address: ambulance.currentLocation.address,
      availability: ambulance.availabilityStatus,
      lastUpdated: ambulance.currentLocation.lastUpdated,
      timestamp: Date.now()
    };

    // Emit to authority dashboard for live tracking
    io.to('authority_dashboard').emit(EVENTS.AMBULANCE.LOCATION_UPDATED, locationData);
    
    // Emit to specific ambulance crew/paramedics
    io.to(`ambulance_${ambulance._id}`).emit(EVENTS.AMBULANCE.LOCATION_UPDATED, locationData);
    
    // Emit to related incident viewers (if assigned to incident)
    if (incident) {
      io.to(`incident_${incident._id}`).emit(EVENTS.AMBULANCE.LOCATION_UPDATED, {
        ...locationData,
        incidentId: incident._id,
        incidentType: incident.incidentType,
        severityLevel: incident.severityLevel
      });
    }
    
    // Emit to destination hospital (if assigned)
    if (hospital) {
      io.to(`hospital_${hospital._id}`).emit(EVENTS.AMBULANCE.LOCATION_UPDATED, {
        ...locationData,
        hospitalId: hospital._id,
        hospitalName: hospital.name,
        eta: calculateETA(ambulance.currentLocation.coordinates, hospital.location.coordinates)
      });
    }
    
    // Emit location streaming for live map rendering
    io.to('paramedic_network').emit(EVENTS.AMBULANCE.LOCATION_STREAMING, locationData);
    
    console.log(`📍 Location update emitted: ${ambulance.vehicleIdentifier} at [${ambulance.currentLocation.coordinates[1].toFixed(6)}, ${ambulance.currentLocation.coordinates[0].toFixed(6)}]`);
  }
};

/**
 * Simple ETA calculation based on distance (placeholder)
 * In production, use actual routing API like Google Maps or OpenRoute
 */
const calculateETA = (from, to) => {
  // Simple haversine distance calculation
  const R = 6371; // Earth's radius in km
  const dLat = (to[1] - from[1]) * Math.PI / 180;
  const dLon = (to[0] - from[0]) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(from[1] * Math.PI / 180) * Math.cos(to[1] * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  // Assume average ambulance speed of 50 km/h
  const etaMinutes = Math.round((distance / 50) * 60);
  return { distance: distance.toFixed(2), etaMinutes, etaTime: new Date(Date.now() + etaMinutes * 60000) };
};

/**
 * Emit location streaming for high-frequency updates
 * Used when ambulance clients send rapid location updates
 * @param {String} ambulanceId - The ambulance ID
 * @param {Array} coordinates - [longitude, latitude]
 * @param {String} address - Current address/location name
 * @param {String} incidentId - Related incident (optional)
 */
const emitLocationStreaming = (ambulanceId, coordinates, address, incidentId = null) => {
  const io = getIOInstance();
  if (io) {
    const streamData = {
      ambulanceId,
      coordinates,
      longitude: coordinates[0],
      latitude: coordinates[1],
      address,
      timestamp: Date.now()
    };

    // Emit to authority dashboard
    io.to('authority_dashboard').emit(EVENTS.AMBULANCE.LOCATION_STREAMING, streamData);
    
    // Emit to specific ambulance room
    io.to(`ambulance_${ambulanceId}`).emit(EVENTS.AMBULANCE.LOCATION_STREAMING, streamData);
    
    // Emit to incident viewers
    if (incidentId) {
      io.to(`incident_${incidentId}`).emit(EVENTS.AMBULANCE.LOCATION_STREAMING, {
        ...streamData,
        incidentId
      });
    }
    
    // Emit to paramedic network for live map
    io.to('paramedic_network').emit(EVENTS.AMBULANCE.LOCATION_STREAMING, streamData);
  }
};

/**
 * ============================================
 * ROLE-BASED EMISSION FUNCTIONS
 * ============================================
 * Advanced functions that emit to specific roles or with permission checks
 */

/**
 * Emit to a specific role only
 */
const emitToRole = (role, eventName, data) => {
  const io = getIOInstance();
  if (io) {
    io.to(`role:${role}`).emit(eventName, data);
    console.log(`📤 Event emitted to role:${role} - ${eventName}`);
  }
};

/**
 * Emit to multiple roles
 */
const emitToRoles = (roles, eventName, data) => {
  const io = getIOInstance();
  if (io && Array.isArray(roles)) {
    roles.forEach(role => {
      io.to(`role:${role}`).emit(eventName, data);
    });
    console.log(`📤 Event emitted to roles: [${roles.join(', ')}] - ${eventName}`);
  }
};

/**
 * Emit to incident staff only
 */
const emitToIncidentStaff = (incidentId, eventName, data) => {
  const io = getIOInstance();
  if (io) {
    io.to(`incident:${incidentId}`).emit(eventName, data);
    io.to('authority_dashboard').emit(eventName, data);
    console.log(`📤 Event emitted to incident staff (${incidentId}) - ${eventName}`);
  }
};

/**
 * Emit to ambulance crew only
 */
const emitToAmbulanceCrew = (ambulanceId, eventName, data) => {
  const io = getIOInstance();
  if (io) {
    io.to(`ambulance:${ambulanceId}`).emit(eventName, data);
    io.to('paramedic_network').emit(eventName, data);
    console.log(`📤 Event emitted to ambulance crew (${ambulanceId}) - ${eventName}`);
  }
};

/**
 * Emit to hospital staff only
 */
const emitToHospitalStaff = (hospitalId, eventName, data) => {
  const io = getIOInstance();
  if (io) {
    io.to(`hospital:${hospitalId}`).emit(eventName, data);
    io.to('hospital_network').emit(eventName, data);
    console.log(`📤 Event emitted to hospital staff (${hospitalId}) - ${eventName}`);
  }
};

/**
 * Emit to authority dashboard only
 */
const emitToAuthority = (eventName, data) => {
  const io = getIOInstance();
  if (io) {
    io.to('authority_dashboard').emit(eventName, data);
    io.to('role:authority').emit(eventName, data);
    console.log(`📤 Event emitted to authority - ${eventName}`);
  }
};

/**
 * Emit to all paramedics and ambulances
 */
const emitToParamedicNetwork = (eventName, data) => {
  const io = getIOInstance();
  if (io) {
    io.to('paramedic_network').emit(eventName, data);
    io.to('ambulance_network').emit(eventName, data);
    console.log(`📤 Event emitted to paramedic network - ${eventName}`);
  }
};

/**
 * Emit to all hospitals
 */
const emitToHospitalNetwork = (eventName, data) => {
  const io = getIOInstance();
  if (io) {
    io.to('hospital_network').emit(eventName, data);
    io.to('role:hospital').emit(eventName, data);
    console.log(`📤 Event emitted to hospital network - ${eventName}`);
  }
};

/**
 * Check if user has permission for an operation
 */
const hasPermission = (userRole, permission) => {
  const ROLE_PERMISSIONS = {
    authority: ['canViewAllIncidents', 'canViewAllAmbulances', 'canDispatch', 'canUpdateIncident'],
    paramedic: ['canUpdateLocation', 'canViewAssignedIncident', 'canUpdateIncidentStatus'],
    ambulance: ['canUpdateLocation', 'canUpdateStatus', 'canViewAssignedIncident'],
    hospital: ['canUpdateBeds', 'canUpdateReadiness', 'canViewPreArrivalAlerts'],
    citizen: ['canReportIncident', 'canViewOwnIncident']
  };

  const permissions = ROLE_PERMISSIONS[userRole] || [];
  return permissions.includes(permission);
};

/**
 * Emit incident status update event (for frontend status timeline)
 * @param {String} incidentId - The incident ID
 * @param {Object} statusData - Status update data
 */
const emitIncidentStatusUpdated = (incidentId, statusData) => {
  const io = getIOInstance();
  if (io) {
    // Emit to specific incident channel
    io.emit(`incident:${incidentId}:status`, {
      status: statusData.status,
      message: statusData.message,
      previousStatus: statusData.previousStatus,
      timestamp: statusData.timestamp || new Date()
    });
    
    // Also emit to general incident updates
    io.emit('incident:updated', {
      incidentId,
      ...statusData
    });
    
    console.log(`📡 Incident status updated event emitted: ${incidentId} - Status: ${statusData.status}`);
  }
};

/**
 * Emit ambulance assigned to incident event (for frontend timeline)
 * @param {String} incidentId - The incident ID
 * @param {Object} ambulanceData - Ambulance assignment data
 */
const emitIncidentAmbulanceUpdate = (incidentId, ambulanceData) => {
  const io = getIOInstance();
  if (io) {
    io.emit(`incident:${incidentId}:ambulance`, {
      ambulanceId: ambulanceData.ambulanceId,
      ambulanceIdentifier: ambulanceData.ambulanceIdentifier,
      message: ambulanceData.message || 'Ambulance assigned',
      eta: ambulanceData.eta,
      timestamp: new Date()
    });
    
    console.log(`📡 Incident ambulance update emitted: ${incidentId}`);
  }
};

/**
 * Emit location update for incident (for frontend timeline)
 * @param {String} incidentId - The incident ID
 * @param {Object} locationData - Location update data
 */
const emitIncidentLocationUpdate = (incidentId, locationData) => {
  const io = getIOInstance();
  if (io) {
    io.emit(`incident:${incidentId}:location`, {
      latitude: locationData.latitude,
      longitude: locationData.longitude,
      accuracy: locationData.accuracy,
      message: locationData.message || 'Location updated',
      timestamp: new Date()
    });
    
    console.log(`📡 Incident location update emitted: ${incidentId}`);
  }
};

// ============================================
// HOSPITAL EMITTERS
// ============================================

/**
 * Emit hospital bed availability update
 * @param {String} hospitalId - Hospital ID
 * @param {Object} bedData - Bed availability data
 */
const emitHospitalBedUpdate = (hospitalId, bedData) => {
  const io = getIOInstance();
  if (io) {
    io.emit(`hospital:${hospitalId}:beds`, {
      availableBeds: bedData.availableBeds,
      totalBeds: bedData.totalBeds,
      occupiedBeds: bedData.occupiedBeds,
      occupancyRate: bedData.occupancyRate,
      timestamp: new Date(),
      message: `${bedData.availableBeds} beds available`
    });
    
    // Also emit to general hospital room
    io.to(`hospital:${hospitalId}`).emit('hospital:beds:updated', bedData);
    
    console.log(`🏥 Hospital bed update emitted: ${hospitalId}`);
  }
};

/**
 * Emit hospital ICU availability update
 * @param {String} hospitalId - Hospital ID
 * @param {Object} icuData - ICU availability data
 */
const emitHospitalICUUpdate = (hospitalId, icuData) => {
  const io = getIOInstance();
  if (io) {
    io.emit(`hospital:${hospitalId}:icu`, {
      availableICUBeds: icuData.availableICUBeds,
      totalICUBeds: icuData.totalICUBeds,
      occupiedICUBeds: icuData.occupiedICUBeds,
      icuOccupancyRate: icuData.icuOccupancyRate,
      timestamp: new Date(),
      message: `${icuData.availableICUBeds} ICU beds available`
    });
    
    // Also emit to general hospital room
    io.to(`hospital:${hospitalId}`).emit('hospital:icu:updated', icuData);
    
    console.log(`🏥 Hospital ICU update emitted: ${hospitalId}`);
  }
};

/**
 * Emit hospital readiness status update
 * @param {String} hospitalId - Hospital ID
 * @param {Object} readinessData - Readiness status data
 */
const emitHospitalReadinessUpdate = (hospitalId, readinessData) => {
  const io = getIOInstance();
  if (io) {
    io.emit(`hospital:${hospitalId}:readiness`, {
      status: readinessData.status,
      previousStatus: readinessData.previousStatus,
      reason: readinessData.reason,
      timestamp: readinessData.timestamp,
      beds: readinessData.beds,
      icu: readinessData.icu,
      message: `Hospital readiness changed to ${readinessData.status}`
    });
    
    // Also emit to general hospital room
    io.to(`hospital:${hospitalId}`).emit('hospital:readiness:updated', readinessData);
    
    console.log(`🏥 Hospital readiness update emitted: ${hospitalId}`);
  }
};

/**
 * Emit pre-arrival patient alert to hospital
 * @param {String} hospitalId - Hospital ID
 * @param {Object} alertData - Patient alert data
 */
const emitPreArrivalPatientAlert = (hospitalId, alertData) => {
  const io = getIOInstance();
  if (io) {
    io.emit(`hospital:${hospitalId}:patient-alert`, {
      incidentId: alertData.incidentId,
      ambulanceId: alertData.ambulanceId,
      victimCount: alertData.victimCount,
      injuryType: alertData.injuryType,
      severity: alertData.severity,
      eta: alertData.eta,
      eta_minutes: alertData.eta_minutes,
      specialization: alertData.specialization,
      contactPerson: alertData.contactPerson,
      additionalInfo: alertData.additionalInfo,
      timestamp: new Date(),
      message: `Pre-arrival alert: ${alertData.victimCount} patient(s) with ETA ${alertData.eta_minutes} min`
    });
    
    // Emit to hospital staff room
    io.to(`hospital:${hospitalId}:staff`).emit('patient:pre-arrival', alertData);
    
    console.log(`🚑 Pre-arrival patient alert emitted: ${hospitalId}`);
  }
};

/**
 * Emit ambulance ETA update to hospital
 * @param {String} hospitalId - Hospital ID
 * @param {Object} etaData - ETA update data
 */
const emitAmbulanceETAUpdate = (hospitalId, etaData) => {
  const io = getIOInstance();
  if (io) {
    io.emit(`hospital:${hospitalId}:ambulance-eta`, {
      ambulanceId: etaData.ambulanceId,
      incidentId: etaData.incidentId,
      etaMinutes: etaData.etaMinutes,
      location: etaData.location,
      status: etaData.status,
      timestamp: new Date(),
      message: `Ambulance ${etaData.ambulanceId} ETA: ${etaData.etaMinutes} minutes`
    });
    
    io.to(`hospital:${hospitalId}`).emit('ambulance:eta:updated', etaData);
    
    console.log(`🚑 Ambulance ETA update emitted: ${hospitalId}`);
  }
};

// ============================================
// EXPORTS
// ============================================

module.exports = {
  setIOInstance,
  getIOInstance,
  emitToAll,
  emitToRoom,
  emitToRooms,
  
  // Role-based emission
  emitToRole,
  emitToRoles,
  emitToIncidentStaff,
  emitToAmbulanceCrew,
  emitToHospitalStaff,
  emitToAuthority,
  emitToParamedicNetwork,
  emitToHospitalNetwork,
  
  // Permission check
  hasPermission,
  
  // Existing functions
  emitIncidentCreated,
  emitIncidentVerified,
  emitAmbulanceAssigned,
  emitHospitalReadinessChanged,
  emitHospitalBedsUpdated,
  emitIncidentStatusChanged,
  emitAmbulanceAvailabilityChanged,
  emitAmbulanceLocationUpdate,
  emitLocationStreaming,
  
  // New functions for frontend timeline updates
  emitIncidentStatusUpdated,
  emitIncidentAmbulanceUpdate,
  emitIncidentLocationUpdate,
  
  // Hospital-specific emitters
  emitHospitalBedUpdate,
  emitHospitalICUUpdate,
  emitHospitalReadinessUpdate,
  emitPreArrivalPatientAlert,
  emitAmbulanceETAUpdate
}
