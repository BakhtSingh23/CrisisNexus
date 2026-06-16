const Dispatch = require('../models/Dispatch');
const Ambulance = require('../models/Ambulance');
const Incident = require('../models/Incident');
const Hospital = require('../models/Hospital');

/**
 * @desc    Create dispatch
 * @route   POST /api/v1/dispatches
 * @access  Private (authority)
 */
exports.createDispatch = async (req, res) => {
  try {
    const { incident, ambulance, priority, hospital } = req.body;

    if (!incident || !ambulance) {
      return res.status(400).json({ success: false, message: 'Please provide incident and ambulance' });
    }

    // Verify incident exists and is verified
    const incidentDoc = await Incident.findById(incident);
    if (!incidentDoc) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    if (incidentDoc.status === 'completed' || incidentDoc.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Cannot dispatch to completed/cancelled incident' });
    }

    // Verify ambulance exists and is available
    const ambulanceDoc = await Ambulance.findById(ambulance);
    if (!ambulanceDoc) {
      return res.status(404).json({ success: false, message: 'Ambulance not found' });
    }

    if (ambulanceDoc.availabilityStatus !== 'available') {
      return res.status(400).json({ success: false, message: 'Ambulance is not available' });
    }

    // Create dispatch
    const dispatch = await Dispatch.create({
      incident,
      ambulance,
      hospital,
      priority: priority || incidentDoc.severityLevel,
      dispatchedBy: req.user.id,
      dispatchTime: Date.now(),
      dispatchStatus: 'dispatched'
    });

    // Update ambulance status
    ambulanceDoc.availabilityStatus = 'busy';
    ambulanceDoc.assignedIncident = incident;
    await ambulanceDoc.save();

    // Update incident status
    incidentDoc.status = 'dispatched';
    incidentDoc.assignedAmbulance = ambulance;
    incidentDoc.dispatchedAt = Date.now();
    await incidentDoc.save();

    await dispatch.populate('incident ambulance hospital dispatchedBy');

    res.status(201).json({ success: true, message: 'Dispatch created successfully', dispatch });
  } catch (error) {
    console.error('Create dispatch error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error creating dispatch' });
  }
};

/**
 * @desc    Get all dispatches
 * @route   GET /api/v1/dispatches
 * @access  Private
 */
exports.getAllDispatches = async (req, res) => {
  try {
    const { status, priority, ambulance, hospital, page = 1, limit = 20 } = req.query;

    const query = {};
    if (status) query.dispatchStatus = status;
    if (priority) query.priority = priority;
    if (ambulance) query.ambulance = ambulance;
    if (hospital) query.hospital = hospital;

    const dispatches = await Dispatch.find(query)
      .populate('incident', 'incidentType severityLevel location')
      .populate('ambulance', 'vehicleIdentifier currentLocation')
      .populate('hospital', 'name location')
      .populate('dispatchedBy', 'name')
      .sort({ dispatchTime: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Dispatch.countDocuments(query);

    res.status(200).json({
      success: true,
      count: dispatches.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      dispatches
    });
  } catch (error) {
    console.error('Get dispatches error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching dispatches' });
  }
};

/**
 * @desc    Get dispatch by ID
 * @route   GET /api/v1/dispatches/:id
 * @access  Private
 */
exports.getDispatchById = async (req, res) => {
  try {
    const dispatch = await Dispatch.findById(req.params.id)
      .populate('incident')
      .populate('ambulance')
      .populate('hospital')
      .populate('dispatchedBy', 'name role')
      .populate('assignedParamedics', 'name phone');

    if (!dispatch) {
      return res.status(404).json({ success: false, message: 'Dispatch not found' });
    }

    res.status(200).json({ success: true, dispatch });
  } catch (error) {
    console.error('Get dispatch error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching dispatch' });
  }
};

/**
 * @desc    Update dispatch
 * @route   PUT /api/v1/dispatches/:id
 * @access  Private (authority)
 */
exports.updateDispatch = async (req, res) => {
  try {
    const dispatch = await Dispatch.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!dispatch) {
      return res.status(404).json({ success: false, message: 'Dispatch not found' });
    }

    res.status(200).json({ success: true, message: 'Dispatch updated successfully', dispatch });
  } catch (error) {
    console.error('Update dispatch error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating dispatch' });
  }
};

/**
 * @desc    Delete dispatch
 * @route   DELETE /api/v1/dispatches/:id
 * @access  Private (authority)
 */
exports.deleteDispatch = async (req, res) => {
  try {
    const dispatch = await Dispatch.findByIdAndDelete(req.params.id);

    if (!dispatch) {
      return res.status(404).json({ success: false, message: 'Dispatch not found' });
    }

    res.status(200).json({ success: true, message: 'Dispatch deleted successfully' });
  } catch (error) {
    console.error('Delete dispatch error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error deleting dispatch' });
  }
};

/**
 * @desc    Update dispatch status
 * @route   PUT /api/v1/dispatches/:id/status
 * @access  Private (authority, paramedic)
 */
exports.updateDispatchStatus = async (req, res) => {
  try {
    const { status, location } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: 'Please provide status' });
    }

    const dispatch = await Dispatch.findById(req.params.id);

    if (!dispatch) {
      return res.status(404).json({ success: false, message: 'Dispatch not found' });
    }

    await dispatch.updateStatus(status, req.user.id, location);

    res.status(200).json({ success: true, message: 'Dispatch status updated successfully', dispatch });
  } catch (error) {
    console.error('Update dispatch status error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating dispatch status' });
  }
};

/**
 * @desc    Assign hospital to dispatch
 * @route   PUT /api/v1/dispatches/:id/assign-hospital
 * @access  Private (authority, paramedic)
 */
exports.assignHospital = async (req, res) => {
  try {
    const { hospitalId } = req.body;

    if (!hospitalId) {
      return res.status(400).json({ success: false, message: 'Please provide hospital ID' });
    }

    const hospital = await Hospital.findById(hospitalId);
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    const dispatch = await Dispatch.findById(req.params.id);
    if (!dispatch) {
      return res.status(404).json({ success: false, message: 'Dispatch not found' });
    }

    await dispatch.assignHospital(hospitalId);

    res.status(200).json({ success: true, message: 'Hospital assigned successfully', dispatch });
  } catch (error) {
    console.error('Assign hospital error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error assigning hospital' });
  }
};

/**
 * @desc    Reassign ambulance
 * @route   PUT /api/v1/dispatches/:id/assign-ambulance
 * @access  Private (authority)
 */
exports.assignAmbulance = async (req, res) => {
  try {
    const { ambulanceId } = req.body;

    const dispatch = await Dispatch.findById(req.params.id);
    if (!dispatch) {
      return res.status(404).json({ success: false, message: 'Dispatch not found' });
    }

    // Free old ambulance
    if (dispatch.ambulance) {
      await Ambulance.findByIdAndUpdate(dispatch.ambulance, {
        availabilityStatus: 'available',
        assignedIncident: null
      });
    }

    // Assign new ambulance
    dispatch.ambulance = ambulanceId;
    await dispatch.save();

    await Ambulance.findByIdAndUpdate(ambulanceId, {
      availabilityStatus: 'busy',
      assignedIncident: dispatch.incident
    });

    res.status(200).json({ success: true, message: 'Ambulance reassigned successfully', dispatch });
  } catch (error) {
    console.error('Assign ambulance error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error assigning ambulance' });
  }
};

/**
 * @desc    Get active dispatches
 * @route   GET /api/v1/dispatches/active
 * @access  Private
 */
exports.getActiveDispatches = async (req, res) => {
  try {
    const dispatches = await Dispatch.findActive()
      .populate('incident', 'incidentType severityLevel location')
      .populate('ambulance', 'vehicleIdentifier currentLocation')
      .populate('hospital', 'name');

    res.status(200).json({ success: true, count: dispatches.length, dispatches });
  } catch (error) {
    console.error('Get active dispatches error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching active dispatches' });
  }
};

/**
 * @desc    Get dispatches by ambulance
 * @route   GET /api/v1/dispatches/ambulance/:ambulanceId
 * @access  Private
 */
exports.getDispatchesByAmbulance = async (req, res) => {
  try {
    const dispatches = await Dispatch.findByAmbulance(req.params.ambulanceId)
      .populate('incident', 'incidentType location')
      .populate('hospital', 'name');

    res.status(200).json({ success: true, count: dispatches.length, dispatches });
  } catch (error) {
    console.error('Get dispatches by ambulance error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching dispatches' });
  }
};

/**
 * @desc    Get dispatches by hospital
 * @route   GET /api/v1/dispatches/hospital/:hospitalId
 * @access  Private
 */
exports.getDispatchesByHospital = async (req, res) => {
  try {
    const dispatches = await Dispatch.findByHospital(req.params.hospitalId)
      .populate('incident', 'incidentType severityLevel')
      .populate('ambulance', 'vehicleIdentifier');

    res.status(200).json({ success: true, count: dispatches.length, dispatches });
  } catch (error) {
    console.error('Get dispatches by hospital error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching dispatches' });
  }
};

/**
 * @desc    Add communication
 * @route   POST /api/v1/dispatches/:id/communication
 * @access  Private
 */
exports.addCommunication = async (req, res) => {
  try {
    const { from, to, message, messageType } = req.body;

    const dispatch = await Dispatch.findById(req.params.id);
    if (!dispatch) {
      return res.status(404).json({ success: false, message: 'Dispatch not found' });
    }

    await dispatch.addCommunication(from, to, message, messageType);

    res.status(200).json({ success: true, message: 'Communication logged successfully', dispatch });
  } catch (error) {
    console.error('Add communication error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error adding communication' });
  }
};

/**
 * @desc    Add treatment
 * @route   POST /api/v1/dispatches/:id/treatment
 * @access  Private (paramedic)
 */
exports.addTreatment = async (req, res) => {
  try {
    const { type, notes } = req.body;

    const dispatch = await Dispatch.findById(req.params.id);
    if (!dispatch) {
      return res.status(404).json({ success: false, message: 'Dispatch not found' });
    }

    await dispatch.addTreatment(type, req.user.id, notes);

    res.status(200).json({ success: true, message: 'Treatment logged successfully', dispatch });
  } catch (error) {
    console.error('Add treatment error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error adding treatment' });
  }
};

/**
 * @desc    Complete dispatch
 * @route   PUT /api/v1/dispatches/:id/complete
 * @access  Private
 */
exports.completeDispatch = async (req, res) => {
  try {
    const dispatch = await Dispatch.findById(req.params.id);
    if (!dispatch) {
      return res.status(404).json({ success: false, message: 'Dispatch not found' });
    }

    await dispatch.complete(req.user.id);

    // Free ambulance
    await Ambulance.findByIdAndUpdate(dispatch.ambulance, {
      availabilityStatus: 'available',
      assignedIncident: null
    });

    // Complete incident
    await Incident.findByIdAndUpdate(dispatch.incident, {
      status: 'completed',
      completedAt: Date.now()
    });

    res.status(200).json({ success: true, message: 'Dispatch completed successfully', dispatch });
  } catch (error) {
    console.error('Complete dispatch error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error completing dispatch' });
  }
};

/**
 * @desc    Cancel dispatch
 * @route   PUT /api/v1/dispatches/:id/cancel
 * @access  Private (authority)
 */
exports.cancelDispatch = async (req, res) => {
  try {
    const { reason } = req.body;

    const dispatch = await Dispatch.findById(req.params.id);
    if (!dispatch) {
      return res.status(404).json({ success: false, message: 'Dispatch not found' });
    }

    await dispatch.cancel(reason, req.user.id);

    // Free ambulance
    await Ambulance.findByIdAndUpdate(dispatch.ambulance, {
      availabilityStatus: 'available',
      assignedIncident: null
    });

    res.status(200).json({ success: true, message: 'Dispatch cancelled successfully', dispatch });
  } catch (error) {
    console.error('Cancel dispatch error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error cancelling dispatch' });
  }
};

/**
 * @desc    Get dispatch statistics
 * @route   GET /api/v1/dispatches/statistics
 * @access  Private (authority)
 */
exports.getDispatchStatistics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate) : new Date();

    const statistics = await Dispatch.getStatistics(start, end);

    res.status(200).json({ success: true, statistics: statistics[0] || {} });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching statistics' });
  }
};