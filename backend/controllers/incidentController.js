const Incident = require('../models/Incident');
const socketEmitter = require('../utils/socketEmitter');
const jsonDB = require('../utils/jsonDatabase');

// Helper to check if MongoDB is available
const isMongoDBAvailable = () => {
  try {
    return require('mongoose').connection.readyState === 1;
  } catch {
    return false;
  }
};

/**
 * @desc    Create new incident
 * @route   POST /api/v1/incidents
 * @access  Private
 */
exports.createIncident = async (req, res) => {
  try {
    const { incidentType, severityLevel, location, description, victimCount, images } = req.body;

    if (!incidentType || !severityLevel || !location) {
      return res.status(400).json({ success: false, message: 'Please provide incident type, severity level, and location' });
    }

    if (!location.coordinates || location.coordinates.length !== 2) {
      return res.status(400).json({ success: false, message: 'Please provide valid coordinates [longitude, latitude]' });
    }

    let incident;

    if (isMongoDBAvailable()) {
      // Use MongoDB
      incident = await Incident.create({
        incidentType,
        severityLevel,
        location: { type: 'Point', coordinates: location.coordinates, address: location.address },
        description,
        victimCount: victimCount || 1,
        images: images || [],
        reportedBy: req.user.id,
        status: 'reported'
      });
    } else {
      // Fallback to JSON database
      incident = jsonDB.addIncident({
        incidentType,
        severityLevel,
        location: { type: 'Point', coordinates: location.coordinates, address: location.address },
        description,
        victimCount: victimCount || 1,
        images: images || [],
        reportedBy: req.user?.id || 'unknown',
        status: 'reported'
      });
    }

    // Emit real-time event to authority dashboards
    socketEmitter.emitIncidentCreated(incident);

    res.status(201).json({ success: true, message: 'Incident reported successfully', incident });
  } catch (error) {
    console.error('Create incident error:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message || 'Validation error' });
    }
    
    res.status(500).json({ success: false, message: error.message || 'Error creating incident' });
  }
};

/**
 * @desc    Get all incidents
 * @route   GET /api/v1/incidents
 * @access  Private
 */
exports.getAllIncidents = async (req, res) => {
  try {
    const { status, severityLevel, incidentType, page = 1, limit = 20 } = req.query;

    const query = {};
    if (status) query.status = status;
    if (severityLevel) query.severityLevel = severityLevel;
    if (incidentType) query.incidentType = incidentType;

    let incidents, total;

    if (isMongoDBAvailable()) {
      // Use MongoDB
      incidents = await Incident.find(query)
        .populate('reportedBy', 'name email phone')
        .populate('assignedAmbulance', 'vehicleIdentifier availabilityStatus')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

      total = await Incident.countDocuments(query);
    } else {
      // Fallback to JSON database
      const allIncidents = jsonDB.getAllIncidents(query);
      total = allIncidents.length;
      incidents = allIncidents
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice((page - 1) * limit, page * limit);
    }

    res.status(200).json({
      success: true,
      count: incidents.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      incidents,
      database: isMongoDBAvailable() ? 'MongoDB' : 'JSON (Local)'
    });
  } catch (error) {
    console.error('Get all incidents error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching incidents' });
  }
};

/**
 * @desc    Get incident by ID
 * @route   GET /api/v1/incidents/:id
 * @access  Private
 */
exports.getIncidentById = async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id)
      .populate('reportedBy', 'name email phone role')
      .populate('assignedAmbulance', 'vehicleIdentifier vehicleType currentLocation')
      .populate('assignedParamedics', 'name phone')
      .populate('verifiedBy', 'name role')
      .populate('notes.addedBy', 'name role');

    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    res.status(200).json({ success: true, incident });
  } catch (error) {
    console.error('Get incident error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching incident' });
  }
};

/**
 * @desc    Update incident
 * @route   PUT /api/v1/incidents/:id
 * @access  Private (authority)
 */
exports.updateIncident = async (req, res) => {
  try {
    const fieldsToUpdate = { description: req.body.description, severityLevel: req.body.severityLevel, victimCount: req.body.victimCount };
    Object.keys(fieldsToUpdate).forEach(key => fieldsToUpdate[key] === undefined && delete fieldsToUpdate[key]);

    const incident = await Incident.findByIdAndUpdate(req.params.id, fieldsToUpdate, { new: true, runValidators: true });

    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    res.status(200).json({ success: true, message: 'Incident updated successfully', incident });
  } catch (error) {
    console.error('Update incident error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating incident' });
  }
};

/**
 * @desc    Delete incident
 * @route   DELETE /api/v1/incidents/:id
 * @access  Private (authority)
 */
exports.deleteIncident = async (req, res) => {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);

    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    res.status(200).json({ success: true, message: 'Incident deleted successfully' });
  } catch (error) {
    console.error('Delete incident error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error deleting incident' });
  }
};

/**
 * @desc    Verify incident
 * @route   PUT /api/v1/incidents/:id/verify
 * @access  Private (authority)
 */
exports.verifyIncident = async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    if (incident.status !== 'reported') {
      return res.status(400).json({ success: false, message: `Cannot verify incident with status: ${incident.status}` });
    }

    incident.status = 'verified';
    incident.verifiedBy = req.user.id;
    incident.verifiedAt = Date.now();
    await incident.save();

    // Emit event to all relevant clients
    socketEmitter.emitIncidentVerified(incident);

    res.status(200).json({ success: true, message: 'Incident verified successfully', incident });
  } catch (error) {
    console.error('Verify incident error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error verifying incident' });
  }
};

/**
 * @desc    Dispatch incident
 * @route   PUT /api/v1/incidents/:id/dispatch
 * @access  Private (authority)
 */
exports.dispatchIncident = async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    incident.status = 'dispatched';
    incident.dispatchedAt = Date.now();
    await incident.save();

    res.status(200).json({ success: true, message: 'Incident dispatched successfully', incident });
  } catch (error) {
    console.error('Dispatch incident error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error dispatching incident' });
  }
};

/**
 * @desc    Complete incident
 * @route   PUT /api/v1/incidents/:id/complete
 * @access  Private (authority, paramedic)
 */
exports.completeIncident = async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    incident.status = 'completed';
    incident.completedAt = Date.now();
    await incident.save();

    res.status(200).json({ success: true, message: 'Incident completed successfully', incident });
  } catch (error) {
    console.error('Complete incident error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error completing incident' });
  }
};

/**
 * @desc    Cancel incident
 * @route   PUT /api/v1/incidents/:id/cancel
 * @access  Private (authority)
 */
exports.cancelIncident = async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    incident.status = 'cancelled';
    await incident.save();

    res.status(200).json({ success: true, message: 'Incident cancelled successfully', incident });
  } catch (error) {
    console.error('Cancel incident error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error cancelling incident' });
  }
};

/**
 * @desc    Get nearby incidents
 * @route   GET /api/v1/incidents/nearby
 * @access  Private
 */
exports.getNearbyIncidents = async (req, res) => {
  try {
    const { longitude, latitude, radius = 5000 } = req.query;

    if (!longitude || !latitude) {
      return res.status(400).json({ success: false, message: 'Please provide longitude and latitude' });
    }

    const incidents = await Incident.findNearby(parseFloat(longitude), parseFloat(latitude), parseInt(radius));

    res.status(200).json({ success: true, count: incidents.length, incidents });
  } catch (error) {
    console.error('Get nearby incidents error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching nearby incidents' });
  }
};

/**
 * @desc    Get active incidents
 * @route   GET /api/v1/incidents/active
 * @access  Private
 */
exports.getActiveIncidents = async (req, res) => {
  try {
    const incidents = await Incident.find({
      status: { $in: ['reported', 'verified', 'dispatched', 'in_progress'] }
    })
      .populate('reportedBy', 'name phone')
      .populate('assignedAmbulance', 'vehicleIdentifier')
      .sort({ severityLevel: 1, createdAt: 1 });

    res.status(200).json({ success: true, count: incidents.length, incidents });
  } catch (error) {
    console.error('Get active incidents error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching active incidents' });
  }
};

/**
 * @desc    Get incidents by status
 * @route   GET /api/v1/incidents/status/:status
 * @access  Private
 */
exports.getIncidentsByStatus = async (req, res) => {
  try {
    const incidents = await Incident.find({ status: req.params.status })
      .populate('reportedBy', 'name')
      .populate('assignedAmbulance', 'vehicleIdentifier')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: incidents.length, incidents });
  } catch (error) {
    console.error('Get incidents by status error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching incidents' });
  }
};

/**
 * @desc    Add note to incident
 * @route   POST /api/v1/incidents/:id/notes
 * @access  Private
 */
exports.addIncidentNote = async (req, res) => {
  try {
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ success: false, message: 'Please provide note content' });
    }

    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    await incident.addNote(req.user.id, content);

    res.status(200).json({ success: true, message: 'Note added successfully', incident });
  } catch (error) {
    console.error('Add note error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error adding note' });
  }
};

/**
 * @desc    Upload incident images
 * @route   POST /api/v1/incidents/:id/images
 * @access  Private
 */
exports.uploadIncidentImages = async (req, res) => {
  try {
    // TODO: Implement file upload with multer
    res.status(501).json({ success: false, message: 'Image upload not implemented yet' });
  } catch (error) {
    console.error('Upload images error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error uploading images' });
  }
};

/**
 * @desc    Update incident status
 * @route   PUT /api/v1/incidents/:id/status
 * @access  Private (authority)
 */
exports.updateIncidentStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: 'Please provide a status' });
    }

    // Validate status value
    const validStatuses = ['reported', 'verified', 'dispatched', 'in_progress', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    const oldStatus = incident.status;
    incident.status = status;

    // Update status history
    if (!incident.statusHistory) {
      incident.statusHistory = [];
    }
    incident.statusHistory.push({
      status: status,
      changedBy: req.user.id,
      timestamp: new Date()
    });

    // Set timestamps for specific statuses
    if (status === 'verified') {
      incident.verifiedBy = req.user.id;
      incident.verifiedAt = new Date();
    } else if (status === 'dispatched') {
      incident.dispatchedAt = new Date();
    } else if (status === 'completed') {
      incident.completedAt = new Date();
      if (incident.dispatchedAt) {
        incident.responseTime = Math.round((incident.completedAt - incident.createdAt) / 60000);
      }
    }

    await incident.save();

    // Emit real-time event
    socketEmitter.emitIncidentStatusUpdated(incident._id, {
      status: status,
      message: `Incident status updated to ${status}`,
      previousStatus: oldStatus,
      timestamp: new Date()
    });

    res.status(200).json({ success: true, message: 'Incident status updated', incident });
  } catch (error) {
    console.error('Update incident status error:', error);
    
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message || 'Validation error' });
    }
    
    res.status(500).json({ success: false, message: error.message || 'Error updating incident status' });
  }
};

/**
 * @desc    Cancel incident
 * @route   PUT /api/v1/incidents/:id/cancel
 * @access  Private (citizen can cancel own, authority can cancel any)
 */
exports.cancelIncident = async (req, res) => {
  try {
    const { reason } = req.body;

    const incident = await Incident.findById(req.params.id);

    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    // Check authorization - citizen can only cancel own incidents
    if (req.user.role === 'citizen' && incident.reportedBy.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this incident' });
    }

    // Cannot cancel already completed incidents
    if (incident.status === 'completed') {
      return res.status(400).json({ success: false, message: 'Cannot cancel a completed incident' });
    }

    // Cannot cancel already cancelled incidents
    if (incident.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Incident is already cancelled' });
    }

    const oldStatus = incident.status;
    incident.status = 'cancelled';

    // Add to status history
    if (!incident.statusHistory) {
      incident.statusHistory = [];
    }
    incident.statusHistory.push({
      status: 'cancelled',
      changedBy: req.user.id,
      timestamp: new Date()
    });

    // Add cancellation note
    if (reason) {
      if (!incident.notes) {
        incident.notes = [];
      }
      incident.notes.push({
        addedBy: req.user.id,
        content: `Incident cancelled: ${reason}`,
        timestamp: new Date()
      });
    }

    await incident.save();

    // Emit real-time event
    socketEmitter.emitIncidentStatusUpdated(incident._id, {
      status: 'cancelled',
      message: reason ? `Incident cancelled: ${reason}` : 'Incident has been cancelled',
      previousStatus: oldStatus,
      timestamp: new Date()
    });

    res.status(200).json({ success: true, message: 'Incident cancelled successfully', incident });
  } catch (error) {
    console.error('Cancel incident error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error cancelling incident' });
  }
};

/**
 * @desc    Get user's own incidents
 * @route   GET /api/v1/incidents/my-incidents
 * @access  Private
 */
exports.getMyIncidents = async (req, res) => {
  try {
    const incidents = await Incident.find({ reportedBy: req.user.id })
      .populate('assignedAmbulance', 'vehicleIdentifier currentLocation')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: incidents.length, incidents });
  } catch (error) {
    console.error('Get my incidents error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching incidents' });
  }
};