const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const Ambulance = require('./models/Ambulance');
const Incident = require('./models/Incident');
const Hospital = require('./models/Hospital');
const EVENTS = require('./constants/socketEvents');
const socketEmitter = require('./utils/socketEmitter');

/**
 * ============================================
 * VALIDATION UTILITIES
 * ============================================
 */

/**
 * Validate and sanitize ID inputs
 */
const validateId = (id) => {
  if (!id || typeof id !== 'string') return false;
  // MongoDB ObjectId pattern: 24 hex characters
  return /^[a-f\d]{24}$/i.test(id);
};

/**
 * Validate coordinates
 */
const validateCoordinates = (latitude, longitude) => {
  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);
  
  if (isNaN(lat) || isNaN(lng)) return false;
  if (lat < -90 || lat > 90) return false;
  if (lng < -180 || lng > 180) return false;
  
  return { latitude: lat, longitude: lng };
};

/**
 * Validate event payload structure
 */
const validatePayload = (payload, requiredFields) => {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Payload must be an object' };
  }

  for (const field of requiredFields) {
    if (!(field in payload)) {
      return { valid: false, error: `Missing required field: ${field}` };
    }
  }

  return { valid: true };
};

/**
 * ============================================
 * ROLE DEFINITIONS & PERMISSIONS
 * ============================================
 */
const ROLES = {
  AUTHORITY: 'authority',
  AMBULANCE: 'ambulance',
  PARAMEDIC: 'paramedic',
  HOSPITAL: 'hospital',
  CITIZEN: 'citizen'
};

const ROLE_PERMISSIONS = {
  authority: {
    canViewAllIncidents: true,
    canViewAllAmbulances: true,
    canDispatch: true,
    canUpdateIncident: true,
    canBroadcast: true
  },
  ambulance: {
    canUpdateLocation: true,
    canUpdateStatus: true,
    canViewAssignedIncident: true,
    canUpdateAssignment: true
  },
  paramedic: {
    canUpdateLocation: true,
    canViewAssignedIncident: true,
    canUpdateIncidentStatus: true,
    canViewNearbyIncidents: true
  },
  hospital: {
    canUpdateBeds: true,
    canUpdateReadiness: true,
    canViewPreArrivalAlerts: true,
    canBroadcastStatus: true
  },
  citizen: {
    canReportIncident: true,
    canViewOwnIncident: true
  }
};

/**
 * Initialize Socket.IO server
 */
const initializeSocket = (server) => {
  const io = socketIO(server, {
    cors: {
      origin: [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:3002',
        'http://localhost:3003',
        'http://localhost:3004',
        'http://localhost:5173'
      ],
      credentials: true,
      methods: ['GET', 'POST']
    },
    pingTimeout: 60000,
    pingInterval: 25000
  });

  /**
   * ============================================
   * AUTHENTICATION MIDDLEWARE
   * ============================================
   * Validates JWT token and checks account status
   * Rejects unauthorized connections
   */
  io.use(async (socket, next) => {
    try {
      // Extract token from auth header or handshake
      const token = socket.handshake.auth.token || 
                    socket.handshake.query.token ||
                    socket.handshake.headers.authorization?.split(' ')[1];

      // Allow connections without token for testing/demo (can be restricted in production)
      if (!token) {
        console.warn(`⚠️ Connection without token (${socket.id}) - allowing for demo mode`);
        socket.user = {
          id: 'demo-user',
          name: 'Demo User',
          email: 'demo@example.com',
          role: 'citizen',
          accountStatus: 'active',
          permissions: ROLE_PERMISSIONS.citizen || {},
          isDemo: true
        };
        return next();
      }

      // Verify JWT signature and expiration
      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (jwtError) {
        console.warn(`🔒 Connection rejected: Invalid JWT token (${socket.id})`);
        return next(new Error('Invalid or expired token'));
      }

      // Check if it's a non-MongoDB ID (from JSON database)
      const isMongoId = /^[a-f\d]{24}$/i.test(decoded.id);
      
      let user;
      if (isMongoId) {
        // Fetch user from MongoDB
        user = await User.findById(decoded.id).select('+password');
      } else {
        // For JSON database users, create a minimal user object
        const jsonUserDB = require('./utils/jsonUserDatabase');
        user = await jsonUserDB.findUserById(decoded.id);
      }
      
      if (!user) {
        console.warn(`🔒 Connection rejected: User not found (${socket.id})`);
        return next(new Error('User not found'));
      }

      // Check account status
      if (user.accountStatus !== 'active') {
        console.warn(`🔒 Connection rejected: User account is ${user.accountStatus} (${user.email})`);
        return next(new Error(`Account is ${user.accountStatus}`));
      }

      // Check role validity
      if (!Object.values(ROLES).includes(user.role)) {
        console.warn(`🔒 Connection rejected: Invalid user role '${user.role}' (${user.email})`);
        return next(new Error('Invalid user role'));
      }

      // Attach user info to socket
      socket.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        accountStatus: user.accountStatus,
        permissions: ROLE_PERMISSIONS[user.role] || {}
      };

      // Authentication successful
      console.log(`✅ Auth validated: ${user.name} (${user.role})`);
      next();
    } catch (error) {
      console.error('🔒 Unexpected auth error:', error.message);
      next(new Error('Authentication failed'));
    }
  });

  /**
   * ============================================
   * AUTHORIZATION MIDDLEWARE
   * ============================================
   * Validates socket operations against user permissions
   */
  const checkPermission = (socket, permission) => {
    if (!socket.user) {
      throw new Error('User not authenticated');
    }
    if (!socket.user.permissions[permission]) {
      throw new Error(`Permission denied: ${permission}`);
    }
    return true;
  };

  /**
   * ============================================
   * CONNECTION HANDLER
   * ============================================
   */
  io.on('connection', (socket) => {
    const user = socket.user;
    
    console.log(`\n┌─ NEW CONNECTION ─────────────────────┐`);
    console.log(`│ Socket ID:   ${socket.id}`);
    console.log(`│ User:        ${user.name}`);
    console.log(`│ Email:       ${user.email}`);
    console.log(`│ Role:        ${user.role}`);
    console.log(`└──────────────────────────────────────┘\n`);

    /**
     * ROLE-BASED ROOM ASSIGNMENT
     * Automatically join rooms based on user role and metadata
     */
    assignRoleBasedRooms(socket, user);

    // Send welcome message
    socket.emit(EVENTS.CONNECTION.CONNECTED, {
      message: 'Successfully connected to Emergency Response System',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      permissions: user.permissions,
      assignedRooms: Array.from(socket.rooms),
      timestamp: new Date().toISOString()
    });

    // Notify others in role room about new connection
    socket.to(`role:${user.role}`).emit(EVENTS.CONNECTION.USER_JOINED, {
      userId: user.id,
      userName: user.name,
      email: user.email,
      role: user.role,
      timestamp: new Date().toISOString()
    });

    // ============================================
    // INCIDENT ROOM MANAGEMENT
    // ============================================

    socket.on(EVENTS.ROOM.JOIN_INCIDENT, (incidentId) => {
      try {
        // Validate incident ID format
        if (!incidentId || typeof incidentId !== 'string') {
          console.warn(`⚠️  Invalid incident ID from ${user.email}: ${incidentId}`);
          socket.emit('error', {
            code: 'INVALID_INCIDENT_ID',
            message: 'Invalid incident ID provided',
            timestamp: new Date().toISOString()
          });
          return;
        }

        // Check permission based on role
        if (user.role === 'citizen') {
          // Citizens can only view their own incidents (handled at incident fetch)
          console.log(`   ${user.name} requested to join incident: ${incidentId}`);
        }

        socket.join(`incident:${incidentId}`);
        console.log(`✓ ${user.name} (${user.role}) joined incident room: ${incidentId}`);
        
        socket.emit(EVENTS.ROOM.INCIDENT_JOINED, {
          incidentId,
          role: user.role,
          message: `Successfully joined incident ${incidentId}`,
          timestamp: new Date().toISOString()
        });

        // Notify others in incident room
        socket.to(`incident:${incidentId}`).emit('user_joined_incident', {
          userId: user.id,
          userName: user.name,
          role: user.role,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error(`❌ Error joining incident room (${user.email}):`, {
          error: error.message,
          stack: error.stack,
          incidentId,
          userId: user.id
        });
        socket.emit('error', {
          code: 'JOIN_INCIDENT_ERROR',
          message: 'Failed to join incident room. Please try again.',
          timestamp: new Date().toISOString()
        });
      }
    });

    socket.on(EVENTS.ROOM.LEAVE_INCIDENT, (incidentId) => {
      try {
        socket.leave(`incident:${incidentId}`);
        console.log(`   ✓ ${user.name} left incident room: ${incidentId}`);
        
        socket.emit(EVENTS.ROOM.INCIDENT_LEFT, {
          incidentId,
          message: `Left incident ${incidentId}`,
          timestamp: new Date().toISOString()
        });

        // Notify others in incident room
        socket.to(`incident:${incidentId}`).emit('user_left_incident', {
          userId: user.id,
          userName: user.name,
          role: user.role
        });
      } catch (error) {
        console.error('Leave incident error:', error);
        socket.emit('error', { message: 'Failed to leave incident room' });
      }
    });

    // ============================================
    // AMBULANCE ROOM MANAGEMENT
    // ============================================

    socket.on(EVENTS.ROOM.JOIN_AMBULANCE, (ambulanceId) => {
      try {
        if (!ambulanceId) {
          socket.emit('error', { message: 'Invalid ambulance ID' });
          return;
        }

        // Role-based access control
        if (user.role === 'paramedic' || user.role === 'ambulance' || user.role === 'authority') {
          socket.join(`ambulance:${ambulanceId}`);
          console.log(`   ✓ ${user.name} (${user.role}) joined ambulance room: ${ambulanceId}`);
          
          socket.emit('ambulance_joined', {
            ambulanceId,
            message: `Joined ambulance tracking: ${ambulanceId}`
          });
        } else {
          socket.emit('error', { message: 'Permission denied: Cannot access ambulance data' });
        }
      } catch (error) {
        console.error('Join ambulance error:', error);
        socket.emit('error', { message: 'Failed to join ambulance room' });
      }
    });

    socket.on(EVENTS.ROOM.LEAVE_AMBULANCE, (ambulanceId) => {
      try {
        socket.leave(`ambulance:${ambulanceId}`);
        console.log(`   ✓ ${user.name} left ambulance room: ${ambulanceId}`);
      } catch (error) {
        console.error('Leave ambulance error:', error);
      }
    });

    // ============================================
    // HOSPITAL ROOM MANAGEMENT
    // ============================================

    socket.on(EVENTS.ROOM.JOIN_HOSPITAL, (hospitalId) => {
      try {
        if (!hospitalId) {
          socket.emit('error', { message: 'Invalid hospital ID' });
          return;
        }

        // Role-based access control
        if (user.role === 'hospital' || user.role === 'authority' || user.role === 'paramedic') {
          socket.join(`hospital:${hospitalId}`);
          console.log(`   ✓ ${user.name} (${user.role}) joined hospital room: ${hospitalId}`);
          
          socket.emit('hospital_joined', {
            hospitalId,
            message: `Joined hospital tracking: ${hospitalId}`
          });
        } else {
          socket.emit('error', { message: 'Permission denied: Cannot access hospital data' });
        }
      } catch (error) {
        console.error('Join hospital error:', error);
        socket.emit('error', { message: 'Failed to join hospital room' });
      }
    });

    socket.on(EVENTS.ROOM.LEAVE_HOSPITAL, (hospitalId) => {
      try {
        socket.leave(`hospital:${hospitalId}`);
        console.log(`   ✓ ${user.name} left hospital room: ${hospitalId}`);
      } catch (error) {
        console.error('Leave hospital error:', error);
      }
    });

    // ============================================
    // DISPATCH ROOM MANAGEMENT
    // ============================================

    socket.on(EVENTS.ROOM.JOIN_DISPATCH, (dispatchId) => {
      try {
        if (!dispatchId) {
          socket.emit('error', { message: 'Invalid dispatch ID' });
          return;
        }

        socket.join(`dispatch:${dispatchId}`);
        console.log(`   ✓ ${user.name} (${user.role}) joined dispatch room: ${dispatchId}`);
        
        socket.emit(EVENTS.ROOM.DISPATCH_JOINED, {
          dispatchId,
          message: `Joined dispatch ${dispatchId}`,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error('Join dispatch error:', error);
        socket.emit('error', { message: 'Failed to join dispatch room' });
      }
    });

    socket.on(EVENTS.ROOM.LEAVE_DISPATCH, (dispatchId) => {
      try {
        socket.leave(`dispatch:${dispatchId}`);
        console.log(`   ✓ ${user.name} left dispatch room: ${dispatchId}`);
        
        socket.emit(EVENTS.ROOM.DISPATCH_LEFT, {
          dispatchId,
          message: `Left dispatch ${dispatchId}`,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error('Leave dispatch error:', error);
        socket.emit('error', { message: 'Failed to leave dispatch room' });
      }
    });

    // ============================================
    // REAL-TIME DATA STREAMING
    // ============================================

    /**
     * Ambulance location streaming - Real-time tracking
     * Only allow ambulance and paramedic roles to update location
     */
    socket.on(EVENTS.AMBULANCE.LOCATION_STREAMING, async (data) => {
      try {
        // Validate data structure
        if (!data || typeof data !== 'object') {
          console.warn(`⚠️  Malformed location data from ${user.email}`);
          socket.emit('error', {
            code: 'INVALID_DATA_FORMAT',
            message: 'Location data must be a valid object',
            timestamp: new Date().toISOString()
          });
          return;
        }

        // Permission check
        if (!user.permissions.canUpdateLocation) {
          console.warn(`⚠️  Unauthorized location update attempt by ${user.email} (${user.role})`);
          socket.emit('error', {
            code: 'PERMISSION_DENIED',
            message: 'Permission denied: Cannot update location'
          });
          return;
        }

        const { ambulanceId, longitude, latitude, address } = data;
        
        // Validate required fields
        if (!ambulanceId || longitude === undefined || latitude === undefined) {
          console.warn(`⚠️  Missing required location fields from ${user.email}:`, { ambulanceId, longitude, latitude });
          socket.emit('error', {
            code: 'MISSING_FIELDS',
            message: 'Location update requires: ambulanceId, longitude, latitude',
            timestamp: new Date().toISOString()
          });
          return;
        }

        // Validate coordinate ranges
        if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
          console.warn(`⚠️  Invalid coordinates from ${user.email}:`, { latitude, longitude });
          socket.emit('error', {
            code: 'INVALID_COORDINATES',
            message: 'Invalid latitude or longitude values',
            timestamp: new Date().toISOString()
          });
          return;
        }

        // Update ambulance location in database
        const ambulance = await Ambulance.findByIdAndUpdate(
          ambulanceId,
          {
            'currentLocation.coordinates': [longitude, latitude],
            'currentLocation.lastUpdated': Date.now(),
            ...(address && { 'currentLocation.address': address })
          },
          { new: true }
        ).populate('assignedIncident').populate('crewMembers', 'name');

        if (!ambulance) {
          console.warn(`⚠️  Ambulance not found: ${ambulanceId} (updated by ${user.email})`);
          socket.emit('error', {
            code: 'AMBULANCE_NOT_FOUND',
            message: 'Ambulance not found',
            timestamp: new Date().toISOString()
          });
          return;
        }

        // Emit location update to relevant viewers
        socketEmitter.emitLocationStreaming(
          ambulanceId,
          [longitude, latitude],
          address,
          ambulance.assignedIncident
        );

        console.log(`✓ Location streamed: ${ambulance.vehicleIdentifier} at [${latitude}, ${longitude}] by ${user.name}`);
      } catch (error) {
        console.error(`❌ Location streaming error (${user.email}):`, {
          error: error.message,
          stack: error.stack,
          userId: user.id,
          timestamp: new Date().toISOString()
        });
        socket.emit('error', {
          code: 'LOCATION_UPDATE_ERROR',
          message: 'Failed to update location. Please try again.',
          details: process.env.NODE_ENV === 'development' ? error.message : undefined,
          timestamp: new Date().toISOString()
        });
      }
    });

    /**
     * Ambulance location update - Periodic full update
     */
    socket.on(EVENTS.AMBULANCE.LOCATION_UPDATED, async (data) => {
      try {
        // Validate data structure
        if (!data || typeof data !== 'object') {
          console.warn(`⚠️  Malformed location update from ${user.email}`);
          socket.emit('error', {
            code: 'INVALID_DATA_FORMAT',
            message: 'Location data must be a valid object',
            timestamp: new Date().toISOString()
          });
          return;
        }

        // Permission check
        if (!user.permissions.canUpdateLocation) {
          console.warn(`⚠️  Unauthorized location update by ${user.email} (${user.role})`);
          socket.emit('error', {
            code: 'PERMISSION_DENIED',
            message: 'Permission denied'
          });
          return;
        }

        const { ambulanceId, longitude, latitude, address } = data;
        
        // Validate required fields
        if (!ambulanceId || longitude === undefined || latitude === undefined) {
          console.warn(`⚠️  Missing required fields from ${user.email}`, { ambulanceId, longitude, latitude });
          socket.emit('error', {
            code: 'MISSING_FIELDS',
            message: 'Invalid location data',
            timestamp: new Date().toISOString()
          });
          return;
        }

        // Validate coordinate ranges
        if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
          console.warn(`⚠️  Invalid coordinates from ${user.email}:`, { latitude, longitude });
          socket.emit('error', {
            code: 'INVALID_COORDINATES',
            message: 'Invalid coordinates',
            timestamp: new Date().toISOString()
          });
          return;
        }

        // Update ambulance
        const ambulance = await Ambulance.findByIdAndUpdate(
          ambulanceId,
          {
            'currentLocation.coordinates': [longitude, latitude],
            'currentLocation.lastUpdated': Date.now(),
            ...(address && { 'currentLocation.address': address })
          },
          { new: true }
        ).populate('assignedIncident').populate('assignedParamedic', 'name');

        if (!ambulance) {
          console.warn(`⚠️  Ambulance not found: ${ambulanceId}`);
          socket.emit('error', {
            code: 'AMBULANCE_NOT_FOUND',
            message: 'Ambulance not found',
            timestamp: new Date().toISOString()
          });
          return;
        }

        let incident = null;
        if (ambulance.assignedIncident) {
          incident = await Incident.findById(ambulance.assignedIncident);
        }

        // Emit comprehensive location update
        socketEmitter.emitAmbulanceLocationUpdate(ambulance, incident, null);

        console.log(`✓ Location updated: ${ambulance.vehicleIdentifier} at [${latitude}, ${longitude}] by ${user.name}`);
      } catch (error) {
        console.error(`❌ Location update error (${user.email}):`, {
          error: error.message,
          stack: error.stack,
          userId: user.id,
          timestamp: new Date().toISOString()
        });
        socket.emit('error', {
          code: 'LOCATION_UPDATE_ERROR',
          message: 'Error updating location',
          details: process.env.NODE_ENV === 'development' ? error.message : undefined,
          timestamp: new Date().toISOString()
        });
      }
    });

    // ============================================
    // DEMO SIMULATION EVENTS
    // ============================================
    // These events are broadcast to all connected clients for the
    // ambulance dispatch demo feature. They are purely for demo/visual
    // purposes and do not modify any database records.

    socket.on('incident:reported', (data) => {
      console.log(`🚨 [Demo] Incident reported by ${user.name}:`, data?.id || 'unknown');
      // Broadcast to all other clients so every dashboard can show the incident
      socket.broadcast.emit('incident:reported', {
        ...data,
        reportedBy: user.name,
        timestamp: new Date().toISOString()
      });
    });

    socket.on('ambulance:assigned', (data) => {
      console.log(`🚑 [Demo] Ambulance assigned:`, data?.ambulanceId, '→', data?.incidentId);
      socket.broadcast.emit('ambulance:assigned', {
        ...data,
        timestamp: new Date().toISOString()
      });
    });

    socket.on('ambulance:position_update', (data) => {
      // Broadcast position update to all other clients
      socket.broadcast.emit('ambulance:position_update', {
        ...data,
        timestamp: new Date().toISOString()
      });
    });

    socket.on('ambulance:arrived', (data) => {
      console.log(`✅ [Demo] Ambulance arrived:`, data?.ambulanceId, 'at incident', data?.incidentId);
      socket.broadcast.emit('ambulance:arrived', {
        ...data,
        timestamp: new Date().toISOString()
      });
    });

    // ============================================
    // GLOBAL ERROR HANDLER
    // ============================================

    /**
     * Socket error handler - catches all socket errors
     * Prevents server crash from malformed messages
     */
    socket.on('error', (error) => {
      console.error(`⚠️  Socket error (${user.name}):`, {
        code: error.code || 'UNKNOWN',
        message: error.message,
        stack: error.stack,
        userId: user.id,
        socketId: socket.id,
        timestamp: new Date().toISOString()
      });

      // Attempt to send error notification to client
      try {
        socket.emit('socket_error', {
          code: error.code || 'SOCKET_ERROR',
          message: 'An error occurred with your connection. Please reconnect.',
          timestamp: new Date().toISOString()
        });
      } catch (emitError) {
        console.error(`Failed to emit error to client:`, emitError.message);
      }
    });

    /**
     * Invalid message handler - catches malformed events
     * Validates event payloads before processing
     */
    socket.onAny((eventName, ...args) => {
      // Log all events in development mode
      if (process.env.NODE_ENV === 'development') {
        console.debug(`📨 Socket event: ${eventName} from ${user.email}`);
      }

      // Validate payload isn't null/undefined for events that expect data
      if (args.length > 0) {
        const firstArg = args[0];
        if (firstArg === null || firstArg === undefined) {
          console.warn(`⚠️  Null/undefined payload for event: ${eventName} from ${user.email}`);
          socket.emit('error', {
            code: 'INVALID_PAYLOAD',
            message: `Invalid payload for event: ${eventName}`,
            event: eventName,
            timestamp: new Date().toISOString()
          });
        }
      }
    });

    ////================================================
    // DISCONNECTION HANDLER
    // ============================================

    socket.on(EVENTS.CONNECTION.DISCONNECTED, (reason) => {
      console.log(`\n❌ Disconnected: ${user.name} (${user.role})`);
      console.log(`   Reason: ${reason}`);
      console.log(`   Socket ID: ${socket.id}\n`);
      
      // Notify role-based network
      try {
        socket.to(`role:${user.role}`).emit(EVENTS.CONNECTION.USER_LEFT, {
          userId: user.id,
          userName: user.name,
          role: user.role,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error(`Error notifying role network about disconnection:`, error.message);
      }
    });

    /**
     * Handle connection errors (different from socket errors)
     */
    socket.on('connect_error', (error) => {
      console.error(`🔴 Connection error (${user?.email || 'unknown'}):`, {
        message: error.message,
        code: error.code,
        timestamp: new Date().toISOString()
      });
    });
  });

  return io;
};

/**
 * ============================================
 * ROLE-BASED ROOM ASSIGNMENT
 * ============================================
 * Automatically assigns users to rooms based on their role
 */
const assignRoleBasedRooms = (socket, user) => {
  const roomsToJoin = [];

  // All authenticated users join a global room
  socket.join('connected_users');
  roomsToJoin.push('connected_users');

  // Join role-specific rooms
  switch (user.role) {
    case ROLES.AUTHORITY:
      socket.join('authority_dashboard');
      socket.join('role:authority');
      roomsToJoin.push('authority_dashboard', 'role:authority');
      console.log(`   Assigned to: authority_dashboard, role:authority`);
      break;

    case ROLES.AMBULANCE:
      socket.join('ambulance_network');
      socket.join('role:ambulance');
      socket.join('paramedic_network'); // Ambulances are paramedics
      roomsToJoin.push('ambulance_network', 'role:ambulance', 'paramedic_network');
      console.log(`   Assigned to: ambulance_network, role:ambulance, paramedic_network`);
      break;

    case ROLES.PARAMEDIC:
      socket.join('paramedic_network');
      socket.join('role:paramedic');
      roomsToJoin.push('paramedic_network', 'role:paramedic');
      console.log(`   Assigned to: paramedic_network, role:paramedic`);
      break;

    case ROLES.HOSPITAL:
      socket.join('hospital_network');
      socket.join('role:hospital');
      roomsToJoin.push('hospital_network', 'role:hospital');
      console.log(`   Assigned to: hospital_network, role:hospital`);
      break;

    case ROLES.CITIZEN:
      socket.join('citizen_network');
      socket.join('role:citizen');
      roomsToJoin.push('citizen_network', 'role:citizen');
      console.log(`   Assigned to: citizen_network, role:citizen`);
      break;
  }

  // User-specific room (for direct messaging)
  socket.join(`user:${user.id}`);
  roomsToJoin.push(`user:${user.id}`);

  return roomsToJoin;
};

module.exports = initializeSocket;
