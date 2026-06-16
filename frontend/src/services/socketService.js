/**
 * Socket.IO Service
 * Manages WebSocket connections with authentication and event handling
 * 
 * Features:
 * - Automatic connection to backend Socket.IO server
 * - JWT token-based authentication
 * - Automatic reconnection with exponential backoff
 * - Event listener registration and management
 * - Type-safe event definitions
 * - Error handling and logging
 */

import io from 'socket.io-client';

// Helper to get auth token from localStorage
const getAuthToken = () => {
  // Prefer authToken, but fall back to token to stay compatible with legacy storage
  return localStorage.getItem('authToken') || localStorage.getItem('token');
};

// ============================================================================
// CONFIGURATION
// ============================================================================

// Vite exposes env vars via import.meta.env; fall back to localhost for dev
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';

const SOCKET_CONFIG = {
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  reconnectionAttempts: 5,
  transports: ['websocket', 'polling'],
  autoConnect: false, // Manual connection after auth
};

// ============================================================================
// SOCKET INSTANCE
// ============================================================================

let socket = null;
let eventListeners = {}; // Track registered listeners

/**
 * Initialize Socket.IO connection with authentication
 * @returns {Promise<Socket>} Socket instance
 */
export const initSocket = async (token) => {
  if (socket?.connected) {
    console.log('[Socket] Already connected');
    return socket;
  }

  try {
    // Use the provided token
    const authToken = token || getAuthToken();

    // Create socket instance; if no token, connect without auth to allow public reads/dev
    const authConfig = authToken
      ? {
          auth: { token: authToken },
          query: { token: authToken },
        }
      : {};

    if (!authToken) {
      console.warn('[Socket] No authentication token available; connecting without auth');
    }

    socket = io(SOCKET_URL, {
      ...SOCKET_CONFIG,
      ...authConfig,
    });

    // Setup core event handlers
    setupConnectionHandlers();
    setupAuthHandlers();
    setupReconnectionHandlers();

    // Connect
    socket.connect();

    console.log('[Socket] Initializing connection...');

    return socket;
  } catch (error) {
    console.error('[Socket] Failed to initialize:', error);
    return null;
  }
};

/**
 * Get current socket instance
 * @returns {Socket|null} Socket instance or null if not initialized
 */
export const getSocket = () => {
  return socket;
};

/**
 * Check if socket is connected
 * @returns {boolean} Connection status
 */
export const isSocketConnected = () => {
  return socket?.connected || false;
};

/**
 * Disconnect socket
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    eventListeners = {};
    console.log('[Socket] Disconnected');
  }
};

// ============================================================================
// CONNECTION HANDLERS
// ============================================================================

/**
 * Setup connection event handlers
 */
function setupConnectionHandlers() {
  if (!socket) return;

  socket.on('connect', () => {
    console.log('[Socket] Connected:', socket.id);
    // Notify listeners of connection
    notifyListeners('socket:connected', { socketId: socket.id });
  });

  socket.on('connect_error', (error) => {
    console.error('[Socket] Connection error:', error);
    notifyListeners('socket:error', { error });
  });

  socket.on('error', (error) => {
    console.error('[Socket] Error:', error);
    notifyListeners('socket:error', { error });
  });
}

/**
 * Setup authentication event handlers
 */
function setupAuthHandlers() {
  if (!socket) return;

  socket.on('authenticated', (data) => {
    console.log('[Socket] Authenticated:', data);
    notifyListeners('socket:authenticated', data);
  });

  socket.on('authentication_error', (error) => {
    console.error('[Socket] Authentication error:', error);
    notifyListeners('socket:auth-error', { error });
    // Clear stored token on auth failure to avoid looping invalid creds
    localStorage.removeItem('authToken');
    localStorage.removeItem('token');
  });

  socket.on('unauthorized', (error) => {
    console.error('[Socket] Unauthorized:', error);
    notifyListeners('socket:unauthorized', { error });
  });
}

/**
 * Setup reconnection event handlers
 */
function setupReconnectionHandlers() {
  if (!socket) return;

  socket.on('disconnect', (reason) => {
    console.log('[Socket] Disconnected:', reason);
    notifyListeners('socket:disconnected', { reason });
  });

  socket.on('reconnect', () => {
    console.log('[Socket] Reconnected');
    notifyListeners('socket:reconnected', {});
  });

  socket.on('reconnect_attempt', () => {
    console.log('[Socket] Reconnection attempt...');
    notifyListeners('socket:reconnecting', {});
  });

  socket.on('reconnect_error', (error) => {
    console.error('[Socket] Reconnection error:', error);
    notifyListeners('socket:reconnect-error', { error });
  });

  socket.on('reconnect_failed', () => {
    console.error('[Socket] Reconnection failed');
    notifyListeners('socket:reconnect-failed', {});
  });
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================

/**
 * Register event listener
 * @param {string} event - Event name
 * @param {Function} callback - Event handler
 * @returns {Function} Unsubscribe function
 */
export const onSocketEvent = (event, callback) => {
  if (!socket) {
    console.warn(`[Socket] Socket not initialized, cannot listen to ${event}`);
    return () => {};
  }

  if (!eventListeners[event]) {
    eventListeners[event] = [];
  }

  eventListeners[event].push(callback);
  socket.on(event, callback);

  console.log(`[Socket] Listener registered for: ${event}`);

  // Return unsubscribe function
  return () => offSocketEvent(event, callback);
};

/**
 * Remove event listener
 * @param {string} event - Event name
 * @param {Function} callback - Event handler to remove
 */
export const offSocketEvent = (event, callback) => {
  if (!socket) return;

  socket.off(event, callback);

  if (eventListeners[event]) {
    eventListeners[event] = eventListeners[event].filter(cb => cb !== callback);
  }

  console.log(`[Socket] Listener removed for: ${event}`);
};

/**
 * Listen for event once
 * @param {string} event - Event name
 * @param {Function} callback - Event handler
 */
export const onceSocketEvent = (event, callback) => {
  if (!socket) {
    console.warn(`[Socket] Socket not initialized, cannot listen to ${event}`);
    return;
  }

  socket.once(event, callback);
  console.log(`[Socket] One-time listener registered for: ${event}`);
};

/**
 * Emit event to server
 * @param {string} event - Event name
 * @param {*} data - Event data
 * @param {Function} callback - Optional acknowledgment callback
 */
export const emitSocketEvent = (event, data = null, callback = null) => {
  if (!socket?.connected) {
    console.error('[Socket] Socket not connected, cannot emit', event);
    return;
  }

  if (callback) {
    socket.emit(event, data, callback);
  } else {
    socket.emit(event, data);
  }

  console.log(`[Socket] Event emitted: ${event}`, data);
};

/**
 * Internal function to notify registered listeners
 * @private
 */
function notifyListeners(event, data) {
  if (eventListeners[event]) {
    eventListeners[event].forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`[Socket] Error in listener for ${event}:`, error);
      }
    });
  }
}

// ============================================================================
// INCIDENT EVENTS
// ============================================================================

/**
 * Subscribe to new incident alerts
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToNewIncidents = (callback) => {
  return onSocketEvent('incident:new', callback);
};

/**
 * Subscribe to incident status updates
 * @param {string} incidentId - Incident ID
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToIncidentStatus = (incidentId, callback) => {
  const event = `incident:${incidentId}:status`;
  return onSocketEvent(event, callback);
};

/**
 * Subscribe to incident ambulance assignments
 * @param {string} incidentId - Incident ID
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToIncidentAmbulance = (incidentId, callback) => {
  const event = `incident:${incidentId}:ambulance`;
  return onSocketEvent(event, callback);
};

/**
 * Subscribe to incident location updates
 * @param {string} incidentId - Incident ID
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToIncidentLocation = (incidentId, callback) => {
  const event = `incident:${incidentId}:location`;
  return onSocketEvent(event, callback);
};

/**
 * Subscribe to general incident updates
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToIncidentUpdates = (callback) => {
  return onSocketEvent('incident:updated', callback);
};

// ============================================================================
// HOSPITAL EVENTS
// ============================================================================

/**
 * Subscribe to hospital bed updates
 * @param {string} hospitalId - Hospital ID
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToHospitalBeds = (hospitalId, callback) => {
  const event = `hospital:${hospitalId}:beds`;
  return onSocketEvent(event, callback);
};

/**
 * Subscribe to hospital ICU updates
 * @param {string} hospitalId - Hospital ID
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToHospitalICU = (hospitalId, callback) => {
  const event = `hospital:${hospitalId}:icu`;
  return onSocketEvent(event, callback);
};

/**
 * Subscribe to hospital readiness status updates
 * @param {string} hospitalId - Hospital ID
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToHospitalReadiness = (hospitalId, callback) => {
  const event = `hospital:${hospitalId}:readiness`;
  return onSocketEvent(event, callback);
};

/**
 * Subscribe to hospital patient alerts
 * @param {string} hospitalId - Hospital ID
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToHospitalAlerts = (hospitalId, callback) => {
  const event = `hospital:${hospitalId}:patient-alert`;
  return onSocketEvent(event, callback);
};

/**
 * Subscribe to hospital ambulance ETA updates
 * @param {string} hospitalId - Hospital ID
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToHospitalAmbulanceETA = (hospitalId, callback) => {
  const event = `hospital:${hospitalId}:ambulance-eta`;
  return onSocketEvent(event, callback);
};

/**
 * Subscribe to all hospital events for a hospital
 * @param {string} hospitalId - Hospital ID
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToHospital = (hospitalId, callback) => {
  const event = `hospital:${hospitalId}:update`;
  return onSocketEvent(event, callback);
};

// ============================================================================
// AMBULANCE EVENTS
// ============================================================================

/**
 * Subscribe to ambulance position updates
 * @param {string} ambulanceId - Ambulance ID
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToAmbulancePosition = (ambulanceId, callback) => {
  const event = `ambulance:${ambulanceId}:position`;
  return onSocketEvent(event, callback);
};

/**
 * Subscribe to ambulance status updates
 * @param {string} ambulanceId - Ambulance ID
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToAmbulanceStatus = (ambulanceId, callback) => {
  const event = `ambulance:${ambulanceId}:status`;
  return onSocketEvent(event, callback);
};

/**
 * Subscribe to ambulance assignment updates
 * @param {string} ambulanceId - Ambulance ID
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToAmbulanceAssignment = (ambulanceId, callback) => {
  const event = `ambulance:${ambulanceId}:assignment`;
  return onSocketEvent(event, callback);
};

// ============================================================================
// DISPATCH EVENTS
// ============================================================================

/**
 * Subscribe to dispatch assignments
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToDispatchAssignments = (callback) => {
  return onSocketEvent('dispatch:assignment', callback);
};

/**
 * Subscribe to dispatch cancellations
 * @param {Function} callback - Handler function
 * @returns {Function} Unsubscribe function
 */
export const subscribeToDispatchCancellations = (callback) => {
  return onSocketEvent('dispatch:cancellation', callback);
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Join a specific room (for targeted events)
 * @param {string} room - Room name
 */
export const joinRoom = (room) => {
  if (!socket?.connected) {
    console.warn('[Socket] Socket not connected, cannot join room:', room);
    return;
  }
  emitSocketEvent('join-room', { room });
  console.log(`[Socket] Joined room: ${room}`);
};

/**
 * Leave a specific room
 * @param {string} room - Room name
 */
export const leaveRoom = (room) => {
  if (!socket?.connected) {
    console.warn('[Socket] Socket not connected, cannot leave room:', room);
    return;
  }
  emitSocketEvent('leave-room', { room });
  console.log(`[Socket] Left room: ${room}`);
};

/**
 * Get all active event listeners
 * @returns {Object} Map of event names to listener count
 */
export const getActiveListeners = () => {
  const stats = {};
  Object.entries(eventListeners).forEach(([event, listeners]) => {
    if (listeners.length > 0) {
      stats[event] = listeners.length;
    }
  });
  return stats;
};

/**
 * Get socket statistics
 * @returns {Object} Socket statistics
 */
export const getSocketStats = () => {
  if (!socket) {
    return { connected: false };
  }

  return {
    connected: socket.connected,
    socketId: socket.id,
    url: socket.io.uri,
    listeners: getActiveListeners(),
  };
};

// ============================================================================
// LOGGING & DEBUGGING
// ============================================================================

/**
 * Enable verbose logging (for development)
 */
export const enableSocketLogging = () => {
  if (socket) {
    socket.onAny((event, ...args) => {
      console.log(`[Socket Event] ${event}:`, args);
    });
  }
};

/**
 * Print socket debug information
 */
export const printSocketDebugInfo = () => {
  const stats = getSocketStats();
  console.group('[Socket Debug Info]');
  console.log('Status:', stats.connected ? '✅ Connected' : '❌ Disconnected');
  console.log('Socket ID:', stats.socketId);
  console.log('URL:', stats.url);
  console.log('Active Listeners:', stats.listeners);
  console.groupEnd();
};

export default {
  initSocket,
  getSocket,
  isSocketConnected,
  disconnectSocket,
  onSocketEvent,
  offSocketEvent,
  onceSocketEvent,
  emitSocketEvent,
  subscribeToNewIncidents,
  subscribeToIncidentStatus,
  subscribeToIncidentAmbulance,
  subscribeToIncidentLocation,
  subscribeToIncidentUpdates,
  subscribeToHospitalBeds,
  subscribeToHospitalICU,
  subscribeToHospitalReadiness,
  subscribeToHospitalAlerts,
  subscribeToHospitalAmbulanceETA,
  subscribeToHospital,
  subscribeToAmbulancePosition,
  subscribeToAmbulanceStatus,
  subscribeToAmbulanceAssignment,
  subscribeToDispatchAssignments,
  subscribeToDispatchCancellations,
  joinRoom,
  leaveRoom,
  getActiveListeners,
  getSocketStats,
  enableSocketLogging,
  printSocketDebugInfo,
};
