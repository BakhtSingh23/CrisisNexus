const Ambulance = require('../models/Ambulance');
const Incident = require('../models/Incident');
const Hospital = require('../models/Hospital');
const socketEmitter = require('../utils/socketEmitter');

// Demo data for when MongoDB is unavailable
const DEMO_AMBULANCES = [
  {
    _id: 'demo_amb_001',
    vehicleIdentifier: 'AMB-001',
    currentLocation: {
      type: 'Point',
      coordinates: [-73.935242, 40.73061],
      address: 'Times Square, New York'
    },
    position: [-73.935242, 40.73061],
    vehicleType: 'advanced',
    availabilityStatus: 'available',
    status: 'idle',
    assignedParamedic: null,
    assignedIncident: null,
    equipment: ['oxygen', 'defibrillator', 'stretcher'],
    capacity: { patients: 2, crew: 2 },
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: 'demo_amb_002',
    vehicleIdentifier: 'AMB-002',
    currentLocation: {
      type: 'Point',
      coordinates: [-74.006, 40.7128],
      address: 'Manhattan, New York'
    },
    position: [-74.006, 40.7128],
    vehicleType: 'basic',
    availabilityStatus: 'available',
    status: 'idle',
    assignedParamedic: null,
    assignedIncident: null,
    equipment: ['oxygen', 'stretcher'],
    capacity: { patients: 2, crew: 2 },
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: 'demo_amb_003',
    vehicleIdentifier: 'AMB-003',
    currentLocation: {
      type: 'Point',
      coordinates: [-73.9857, 40.7614],
      address: 'Central Park, New York'
    },
    position: [-73.9857, 40.7614],
    vehicleType: 'critical-care',
    availabilityStatus: 'available',
    status: 'responding',
    assignedParamedic: null,
    assignedIncident: null,
    equipment: ['oxygen', 'defibrillator', 'stretcher', 'medications'],
    capacity: { patients: 1, crew: 2 },
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: 'demo_amb_004',
    vehicleIdentifier: 'AMB-004',
    currentLocation: {
      type: 'Point',
      coordinates: [-73.9776, 40.7649],
      address: 'Upper West Side, New York'
    },
    position: [-73.9776, 40.7649],
    vehicleType: 'basic',
    availabilityStatus: 'on-call',
    status: 'idle',
    assignedParamedic: null,
    assignedIncident: null,
    equipment: ['oxygen', 'stretcher'],
    capacity: { patients: 2, crew: 2 },
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: 'demo_amb_005',
    vehicleIdentifier: 'AMB-005',
    currentLocation: {
      type: 'Point',
      coordinates: [-73.9626, 40.7505],
      address: 'Midtown East, New York'
    },
    position: [-73.9626, 40.7505],
    vehicleType: 'advanced',
    availabilityStatus: 'available',
    status: 'in-transit',
    assignedParamedic: null,
    assignedIncident: null,
    equipment: ['oxygen', 'defibrillator', 'stretcher'],
    capacity: { patients: 2, crew: 2 },
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

/**
 * @desc    Create ambulance
 * @route   POST /api/v1/ambulances
 * @access  Private (authority)
 */
exports.createAmbulance = async (req, res) => {
  try {
    const { vehicleIdentifier, currentLocation, vehicleType, assignedParamedic, equipment, capacity } = req.body;

    if (!vehicleIdentifier || !currentLocation) {
      return res.status(400).json({ success: false, message: 'Please provide vehicle identifier and current location' });
    }

    const ambulance = await Ambulance.create({
      vehicleIdentifier,
      currentLocation: {
        type: 'Point',
        coordinates: currentLocation.coordinates,
        address: currentLocation.address
      },
      vehicleType: vehicleType || 'basic',
      assignedParamedic,
      equipment: equipment || [],
      capacity: capacity || { patients: 2, crew: 2 },
      availabilityStatus: 'available'
    });

    res.status(201).json({ success: true, message: 'Ambulance created successfully', ambulance });
  } catch (error) {
    console.error('Create ambulance error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error creating ambulance' });
  }
};

/**
 * @desc    Get all ambulances
 * @route   GET /api/v1/ambulances
 * @access  Private
 */
exports.getAllAmbulances = async (req, res) => {
  try {
    const { availabilityStatus, vehicleType, page = 1, limit = 20 } = req.query;

    const query = {};
    if (availabilityStatus) query.availabilityStatus = availabilityStatus;
    if (vehicleType) query.vehicleType = vehicleType;

    let ambulances, total;
    
    try {
      ambulances = await Ambulance.find(query)
        .populate('assignedParamedic', 'name phone')
        .populate('assignedIncident', 'incidentType location')
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

      total = await Ambulance.countDocuments(query);
    } catch (dbError) {
      console.warn('⚠️  Database unavailable, using demo ambulances:', dbError.message);
      // Use demo data when database is unavailable
      ambulances = DEMO_AMBULANCES;
      total = DEMO_AMBULANCES.length;
    }

    res.status(200).json({
      success: true,
      count: ambulances.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      ambulances
    });
  } catch (error) {
    console.error('Get ambulances error:', error);
    // Return demo data as fallback
    res.status(200).json({
      success: true,
      count: DEMO_AMBULANCES.length,
      total: DEMO_AMBULANCES.length,
      page: 1,
      pages: 1,
      ambulances: DEMO_AMBULANCES,
      message: 'Using demo data (database unavailable)'
    });
  }
};

/**
 * @desc    Get ambulance by ID
 * @route   GET /api/v1/ambulances/:id
 * @access  Private
 */
exports.getAmbulanceById = async (req, res) => {
  try {
    let ambulance;
    
    try {
      ambulance = await Ambulance.findById(req.params.id)
        .populate('assignedParamedic', 'name phone email')
        .populate('assignedIncident', 'incidentType location severityLevel')
        .populate('crewMembers', 'name phone');
    } catch (dbError) {
      console.warn('⚠️  Database unavailable, checking demo data');
      // Check demo data
      ambulance = DEMO_AMBULANCES.find(a => a._id === req.params.id);
    }

    if (!ambulance) {
      return res.status(404).json({ success: false, message: 'Ambulance not found' });
    }

    res.status(200).json({ success: true, ambulance });
  } catch (error) {
    console.error('Get ambulance error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching ambulance' });
  }
};

/**
 * @desc    Update ambulance
 * @route   PUT /api/v1/ambulances/:id
 * @access  Private (authority)
 */
exports.updateAmbulance = async (req, res) => {
  try {
    const ambulance = await Ambulance.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!ambulance) {
      return res.status(404).json({ success: false, message: 'Ambulance not found' });
    }

    res.status(200).json({ success: true, message: 'Ambulance updated successfully', ambulance });
  } catch (error) {
    console.error('Update ambulance error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating ambulance' });
  }
};

/**
 * @desc    Delete ambulance
 * @route   DELETE /api/v1/ambulances/:id
 * @access  Private (authority)
 */
exports.deleteAmbulance = async (req, res) => {
  try {
    const ambulance = await Ambulance.findByIdAndDelete(req.params.id);

    if (!ambulance) {
      return res.status(404).json({ success: false, message: 'Ambulance not found' });
    }

    res.status(200).json({ success: true, message: 'Ambulance deleted successfully' });
  } catch (error) {
    console.error('Delete ambulance error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error deleting ambulance' });
  }
};

/**
 * @desc    Update ambulance location
 * @route   PUT /api/v1/ambulances/:id/location
 * @access  Private (authority, paramedic)
 */
exports.updateLocation = async (req, res) => {
  try {
    const { longitude, latitude, address } = req.body;

    if (!longitude || !latitude) {
      return res.status(400).json({ success: false, message: 'Please provide longitude and latitude' });
    }

    const ambulance = await Ambulance.findById(req.params.id);

    if (!ambulance) {
      return res.status(404).json({ success: false, message: 'Ambulance not found' });
    }

    await ambulance.updateLocation(parseFloat(longitude), parseFloat(latitude), address);

    // Fetch related data for socket emission
    const updatedAmbulance = await Ambulance.findById(req.params.id)
      .populate('assignedIncident')
      .populate('assignedParamedic', 'name');

    // Emit real-time location update to all relevant viewers
    let incident = null;
    if (updatedAmbulance.assignedIncident) {
      incident = await Incident.findById(updatedAmbulance.assignedIncident);
    }
    
    // Emit location streaming for live map rendering
    socketEmitter.emitLocationStreaming(
      req.params.id,
      [parseFloat(longitude), parseFloat(latitude)],
      address,
      updatedAmbulance.assignedIncident
    );

    res.status(200).json({ success: true, message: 'Location updated successfully', ambulance: updatedAmbulance });
  } catch (error) {
    console.error('Update location error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating location' });
  }
};

/**
 * @desc    Update availability status
 * @route   PUT /api/v1/ambulances/:id/availability
 * @access  Private (authority, paramedic)
 */
exports.updateAvailabilityStatus = async (req, res) => {
  try {
    const { availabilityStatus } = req.body;

    if (!availabilityStatus) {
      return res.status(400).json({ success: false, message: 'Please provide availability status' });
    }

    const ambulance = await Ambulance.findByIdAndUpdate(
      req.params.id,
      { availabilityStatus },
      { new: true, runValidators: true }
    );

    if (!ambulance) {
      return res.status(404).json({ success: false, message: 'Ambulance not found' });
    }

    // Emit availability status change event
    socketEmitter.emitAmbulanceAvailabilityChanged(ambulance);

    res.status(200).json({ success: true, message: 'Availability status updated successfully', ambulance });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating availability' });
  }
};

/**
 * @desc    Get available ambulances
 * @route   GET /api/v1/ambulances/available
 * @access  Private
 */
exports.getAvailableAmbulances = async (req, res) => {
  try {
    const { vehicleType } = req.query;

    const ambulances = await Ambulance.findAvailable(vehicleType)
      .populate('assignedParamedic', 'name phone');

    res.status(200).json({ success: true, count: ambulances.length, ambulances });
  } catch (error) {
    console.error('Get available ambulances error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching available ambulances' });
  }
};

/**
 * @desc    Get nearest ambulances
 * @route   GET /api/v1/ambulances/nearest
 * @access  Private
 */
exports.getNearestAmbulances = async (req, res) => {
  try {
    const { longitude, latitude, limit = 5, vehicleType } = req.query;

    if (!longitude || !latitude) {
      return res.status(400).json({ success: false, message: 'Please provide longitude and latitude' });
    }

    const ambulances = await Ambulance.findNearestAvailable(
      parseFloat(longitude),
      parseFloat(latitude),
      parseInt(limit),
      vehicleType
    ).populate('assignedParamedic', 'name phone');

    res.status(200).json({ success: true, count: ambulances.length, ambulances });
  } catch (error) {
    console.error('Get nearest ambulances error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching nearest ambulances' });
  }
};

/**
 * @desc    Assign ambulance to incident
 * @route   PUT /api/v1/ambulances/:id/assign
 * @access  Private (authority)
 */
exports.assignToIncident = async (req, res) => {
  try {
    const { incidentId, hospitalId } = req.body;

    if (!incidentId) {
      return res.status(400).json({ success: false, message: 'Please provide incident ID' });
    }

    const ambulance = await Ambulance.findById(req.params.id);

    if (!ambulance) {
      return res.status(404).json({ success: false, message: 'Ambulance not found' });
    }

    // Get incident details
    const incident = await Incident.findById(incidentId);
    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    await ambulance.assignToIncident(incidentId, req.user.id);

    // Get hospital if provided (for destination hospital notification)
    let hospital = null;
    if (hospitalId) {
      hospital = await Hospital.findById(hospitalId);
    }

    // Emit event to ambulance, authority, and hospital
    socketEmitter.emitAmbulanceAssigned(ambulance, incident, hospital);

    res.status(200).json({ success: true, message: 'Ambulance assigned to incident successfully', ambulance });
  } catch (error) {
    console.error('Assign to incident error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error assigning ambulance' });
  }
};

/**
 * @desc    Complete assignment
 * @route   PUT /api/v1/ambulances/:id/complete-assignment
 * @access  Private (authority, paramedic)
 */
exports.completeAssignment = async (req, res) => {
  try {
    const ambulance = await Ambulance.findById(req.params.id);

    if (!ambulance) {
      return res.status(404).json({ success: false, message: 'Ambulance not found' });
    }

    await ambulance.completeAssignment(req.user.id);

    res.status(200).json({ success: true, message: 'Assignment completed successfully', ambulance });
  } catch (error) {
    console.error('Complete assignment error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error completing assignment' });
  }
};

/**
 * @desc    Update equipment status
 * @route   PUT /api/v1/ambulances/:id/equipment
 * @access  Private (authority, paramedic)
 */
exports.updateEquipment = async (req, res) => {
  try {
    const { equipmentName, status } = req.body;

    if (!equipmentName || !status) {
      return res.status(400).json({ success: false, message: 'Please provide equipment name and status' });
    }

    const ambulance = await Ambulance.findById(req.params.id);

    if (!ambulance) {
      return res.status(404).json({ success: false, message: 'Ambulance not found' });
    }

    await ambulance.updateEquipment(equipmentName, status);

    res.status(200).json({ success: true, message: 'Equipment status updated successfully', ambulance });
  } catch (error) {
    console.error('Update equipment error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating equipment' });
  }
};

/**
 * @desc    Get ambulance trip history
 * @route   GET /api/v1/ambulances/:id/history
 * @access  Private
 */
exports.getAmbulanceHistory = async (req, res) => {
  try {
    const ambulance = await Ambulance.findById(req.params.id)
      .populate('tripHistory.incident', 'incidentType location');

    if (!ambulance) {
      return res.status(404).json({ success: false, message: 'Ambulance not found' });
    }

    res.status(200).json({
      success: true,
      count: ambulance.tripHistory.length,
      history: ambulance.tripHistory
    });
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching history' });
  }
};

/**
 * @desc    Update fuel level
 * @route   PUT /api/v1/ambulances/:id/fuel
 * @access  Private (authority, paramedic)
 */
exports.updateFuelLevel = async (req, res) => {
  try {
    const { fuelLevel } = req.body;

    if (fuelLevel === undefined || fuelLevel < 0 || fuelLevel > 100) {
      return res.status(400).json({ success: false, message: 'Please provide valid fuel level (0-100)' });
    }

    const ambulance = await Ambulance.findByIdAndUpdate(
      req.params.id,
      { fuelLevel },
      { new: true, runValidators: true }
    );

    if (!ambulance) {
      return res.status(404).json({ success: false, message: 'Ambulance not found' });
    }

    res.status(200).json({ success: true, message: 'Fuel level updated successfully', ambulance });
  } catch (error) {
    console.error('Update fuel error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating fuel level' });
  }
};

/**
 * @desc    Get ambulances by paramedic
 * @route   GET /api/v1/ambulances/paramedic/:paramedicId
 * @access  Private
 */
exports.getAmbulancesByParamedic = async (req, res) => {
  try {
    const ambulance = await Ambulance.findByParamedic(req.params.paramedicId);

    if (!ambulance) {
      return res.status(404).json({ success: false, message: 'No ambulance assigned to this paramedic' });
    }

    res.status(200).json({ success: true, ambulance });
  } catch (error) {
    console.error('Get ambulances by paramedic error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching ambulances' });
  }
};