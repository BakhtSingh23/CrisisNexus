/**
 * Socket Context
 * Provides Socket.IO instance and utilities to all components via React Context
 * 
 * Usage:
 *   const { socket, isConnected, subscribe, emit } = useSocket();
 */

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  initSocket,
  getSocket,
  isSocketConnected,
  disconnectSocket,
  onSocketEvent,
  offSocketEvent,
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
  subscribeToAmbulancePosition,
  subscribeToAmbulanceStatus,
  subscribeToDispatchAssignments,
  joinRoom,
  leaveRoom,
  printSocketDebugInfo,
} from '../services/socketService';
import { useAuth } from './AuthContext';

// ============================================================================
// CONTEXT CREATION
// ============================================================================

const SocketContext = createContext(null);

// ============================================================================
// SOCKET PROVIDER COMPONENT
// ============================================================================

export function SocketProvider({ children }) {
  const { token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  // Initialize socket connection on mount
  useEffect(() => {
    const initializeSocket = async () => {
      try {
        setIsInitializing(true);
        const socketInstance = await initSocket(token);

        if (socketInstance) {
          setSocket(socketInstance);
          
          // Setup connection listeners
          socketInstance.on('connect', () => {
            console.log('[SocketProvider] Connected');
            setIsConnected(true);
            setError(null);
          });

          socketInstance.on('disconnect', (reason) => {
            console.log('[SocketProvider] Disconnected:', reason);
            setIsConnected(false);
          });

          socketInstance.on('connect_error', (err) => {
            console.error('[SocketProvider] Connection error:', err);
            setError(err.message);
          });

          socketInstance.on('authentication_error', (err) => {
            console.error('[SocketProvider] Auth error:', err);
            setError('Authentication failed');
          });
        } else {
          setError('Failed to initialize socket');
        }
      } catch (err) {
        console.error('[SocketProvider] Initialization error:', err);
        setError(err.message);
      } finally {
        setIsInitializing(false);
      }
    };

    if (token) {
      initializeSocket()
    } else {
      console.log('[SocketProvider] Waiting for auth token...')
      setIsInitializing(false)
    }

    // Cleanup on unmount
    return () => {
      disconnectSocket();
    };
  }, [token]);

  // Memoized context value
  const value = {
    socket,
    isConnected,
    error,
    isInitializing,
    subscribe: onSocketEvent,
    unsubscribe: offSocketEvent,
    emit: emitSocketEvent,
    joinRoom,
    leaveRoom,
    // Preset subscription methods
    subscribeToIncidents: subscribeToNewIncidents,
    subscribeToIncidentUpdates: subscribeToIncidentUpdates,
    subscribeToIncidentStatus,
    subscribeToIncidentAmbulance,
    subscribeToIncidentLocation,
    subscribeToHospitalUpdates: (hospitalId, callback) => {
      const unsubBeds = subscribeToHospitalBeds(hospitalId, callback);
      const unsubICU = subscribeToHospitalICU(hospitalId, callback);
      const unsubReadiness = subscribeToHospitalReadiness(hospitalId, callback);
      const unsubAlerts = subscribeToHospitalAlerts(hospitalId, callback);
      const unsubETA = subscribeToHospitalAmbulanceETA(hospitalId, callback);
      
      // Return function to unsubscribe from all
      return () => {
        unsubBeds();
        unsubICU();
        unsubReadiness();
        unsubAlerts();
        unsubETA();
      };
    },
    subscribeToHospitalBeds,
    subscribeToHospitalICU,
    subscribeToHospitalReadiness,
    subscribeToHospitalAlerts,
    subscribeToHospitalAmbulanceETA,
    subscribeToAmbulancePosition,
    subscribeToAmbulanceStatus,
    subscribeToDispatchAssignments,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

// ============================================================================
// CUSTOM HOOKS
// ============================================================================

/**
 * Hook to access socket context
 * @throws {Error} If used outside SocketProvider
 * @returns {Object} Socket context object
 */
export function useSocket() {
  const context = useContext(SocketContext);

  if (!context) {
    throw new Error(
      'useSocket must be used within a SocketProvider. ' +
      'Make sure your component is wrapped with <SocketProvider>.'
    );
  }

  return context;
}

/**
 * Hook to subscribe to a specific event
 * @param {string} event - Event name
 * @param {Function} callback - Event handler
 * @param {Array} dependencies - Dependency array for effect
 * @returns {Object} { isConnected, error }
 */
export function useSocketEvent(event, callback, dependencies = []) {
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    if (!socket || !isConnected) return;

    socket.on(event, callback);

    return () => {
      socket.off(event, callback);
    };
  }, [socket, isConnected, event, callback, ...dependencies]);

  return { isConnected, socket };
}

/**
 * Hook to subscribe to incident status updates
 * @param {string} incidentId - Incident ID
 * @param {Function} callback - Handler function
 * @returns {Object} { isConnected }
 */
export function useIncidentStatus(incidentId, callback) {
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    if (!socket || !isConnected || !incidentId) return;

    const event = `incident:${incidentId}:status`;
    socket.on(event, callback);

    return () => {
      socket.off(event, callback);
    };
  }, [socket, isConnected, incidentId, callback]);

  return { isConnected };
}

/**
 * Hook to subscribe to multiple incident events
 * @param {string} incidentId - Incident ID
 * @param {Object} callbacks - Object with callback functions
 * @param {Function} callbacks.onStatus - Status update handler
 * @param {Function} callbacks.onAmbulance - Ambulance update handler
 * @param {Function} callbacks.onLocation - Location update handler
 * @returns {Object} { isConnected }
 */
export function useIncidentUpdates(incidentId, callbacks = {}) {
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    if (!socket || !isConnected || !incidentId) return;

    const handlers = {
      status: callbacks.onStatus || (() => {}),
      ambulance: callbacks.onAmbulance || (() => {}),
      location: callbacks.onLocation || (() => {}),
    };

    socket.on(`incident:${incidentId}:status`, handlers.status);
    socket.on(`incident:${incidentId}:ambulance`, handlers.ambulance);
    socket.on(`incident:${incidentId}:location`, handlers.location);

    return () => {
      socket.off(`incident:${incidentId}:status`, handlers.status);
      socket.off(`incident:${incidentId}:ambulance`, handlers.ambulance);
      socket.off(`incident:${incidentId}:location`, handlers.location);
    };
  }, [socket, isConnected, incidentId, callbacks]);

  return { isConnected };
}

/**
 * Hook to subscribe to hospital updates
 * @param {string} hospitalId - Hospital ID
 * @param {Object} callbacks - Object with callback functions
 * @param {Function} callbacks.onBeds - Bed update handler
 * @param {Function} callbacks.onICU - ICU update handler
 * @param {Function} callbacks.onReadiness - Readiness update handler
 * @param {Function} callbacks.onAlerts - Alert handler
 * @param {Function} callbacks.onETA - ETA update handler
 * @returns {Object} { isConnected }
 */
export function useHospitalUpdates(hospitalId, callbacks = {}) {
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    if (!socket || !isConnected || !hospitalId) return;

    const handlers = {
      beds: callbacks.onBeds || (() => {}),
      icu: callbacks.onICU || (() => {}),
      readiness: callbacks.onReadiness || (() => {}),
      alerts: callbacks.onAlerts || (() => {}),
      eta: callbacks.onETA || (() => {}),
    };

    socket.on(`hospital:${hospitalId}:beds`, handlers.beds);
    socket.on(`hospital:${hospitalId}:icu`, handlers.icu);
    socket.on(`hospital:${hospitalId}:readiness`, handlers.readiness);
    socket.on(`hospital:${hospitalId}:patient-alert`, handlers.alerts);
    socket.on(`hospital:${hospitalId}:ambulance-eta`, handlers.eta);

    return () => {
      socket.off(`hospital:${hospitalId}:beds`, handlers.beds);
      socket.off(`hospital:${hospitalId}:icu`, handlers.icu);
      socket.off(`hospital:${hospitalId}:readiness`, handlers.readiness);
      socket.off(`hospital:${hospitalId}:patient-alert`, handlers.alerts);
      socket.off(`hospital:${hospitalId}:ambulance-eta`, handlers.eta);
    };
  }, [socket, isConnected, hospitalId, callbacks]);

  return { isConnected };
}

/**
 * Hook to subscribe to ambulance updates
 * @param {string} ambulanceId - Ambulance ID
 * @param {Object} callbacks - Object with callback functions
 * @param {Function} callbacks.onPosition - Position update handler
 * @param {Function} callbacks.onStatus - Status update handler
 * @returns {Object} { isConnected }
 */
export function useAmbulanceUpdates(ambulanceId, callbacks = {}) {
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    if (!socket || !isConnected || !ambulanceId) return;

    const handlers = {
      position: callbacks.onPosition || (() => {}),
      status: callbacks.onStatus || (() => {}),
    };

    socket.on(`ambulance:${ambulanceId}:position`, handlers.position);
    socket.on(`ambulance:${ambulanceId}:status`, handlers.status);

    return () => {
      socket.off(`ambulance:${ambulanceId}:position`, handlers.position);
      socket.off(`ambulance:${ambulanceId}:status`, handlers.status);
    };
  }, [socket, isConnected, ambulanceId, callbacks]);

  return { isConnected };
}

/**
 * Hook to emit events and handle responses
 * @param {string} event - Event name
 * @returns {Function} Function to emit event with optional callback
 */
export function useSocketEmit(event) {
  const { socket, isConnected } = useSocket();

  const emit = useCallback(
    (data = null) => {
      return new Promise((resolve, reject) => {
        if (!socket?.connected) {
          reject(new Error('Socket not connected'));
          return;
        }

        socket.emit(event, data, (response) => {
          resolve(response);
        });
      });
    },
    [socket, isConnected, event]
  );

  return emit;
}

/**
 * Hook to get socket connection status
 * @returns {Object} { isConnected, isInitializing, error }
 */
export function useSocketStatus() {
  const { isConnected, isInitializing, error } = useSocket();
  return { isConnected, isInitializing, error };
}

/**
 * Hook to join/leave rooms automatically
 * @param {string} room - Room name
 */
export function useSocketRoom(room) {
  const { socket, joinRoom, leaveRoom } = useSocket();

  useEffect(() => {
    if (!socket?.connected || !room) return;

    joinRoom(room);

    return () => {
      leaveRoom(room);
    };
  }, [socket, room, joinRoom, leaveRoom]);
}

/**
 * Hook to get socket debug info
 * @returns {Object} Socket statistics and debug info
 */
export function useSocketDebug() {
  const { socket } = useSocket();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!socket) return;

    const updateStats = () => {
      setStats({
        connected: socket.connected,
        socketId: socket.id,
        url: socket.io.uri,
        listeners: Object.keys(socket._callbacks || {}).length,
      });
    };

    updateStats();
    socket.on('connect', updateStats);
    socket.on('disconnect', updateStats);

    return () => {
      socket.off('connect', updateStats);
      socket.off('disconnect', updateStats);
    };
  }, [socket]);

  return stats;
}

export default SocketContext;
