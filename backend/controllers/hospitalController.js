const Hospital = require('../models/Hospital');
const socketEmitter = require('../utils/socketEmitter');

/**
 * @desc    Create hospital
 * @route   POST /api/v1/hospitals
 * @access  Private (authority)
 */
exports.createHospital = async (req, res) => {
  try {
    const { name, location, totalBeds, icuBeds, specializations, facilities, emergencyContact } = req.body;

    if (!name || !location || !totalBeds || !emergencyContact) {
      return res.status(400).json({ success: false, message: 'Please provide name, location, total beds, and emergency contact' });
    }

    const hospital = await Hospital.create({
      name,
      location: {
        type: 'Point',
        coordinates: location.coordinates,
        address: location.address
      },
      totalBeds,
      availableBeds: totalBeds,
      icuBeds: icuBeds || { total: 0, available: 0 },
      specializations: specializations || [],
      facilities: facilities || {},
      emergencyContact,
      readinessStatus: 'ready'
    });

    res.status(201).json({ success: true, message: 'Hospital created successfully', hospital });
  } catch (error) {
    console.error('Create hospital error:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message || 'Validation error' });
    }
    
    res.status(500).json({ success: false, message: error.message || 'Error creating hospital' });
  }
};

/**
 * @desc    Get all hospitals
 * @route   GET /api/v1/hospitals
 * @access  Private
 */
exports.getAllHospitals = async (req, res) => {
  try {
    const { readinessStatus, specialization, city, page = 1, limit = 20 } = req.query;

    const query = {};
    if (readinessStatus) query.readinessStatus = readinessStatus;
    if (specialization) query.specializations = specialization;
    if (city) query['location.address.city'] = new RegExp(city, 'i');

    const hospitals = await Hospital.find(query)
      .populate('administrator', 'name email phone')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Hospital.countDocuments(query);

    res.status(200).json({
      success: true,
      count: hospitals.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      hospitals
    });
  } catch (error) {
    console.error('Get hospitals error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching hospitals' });
  }
};

/**
 * @desc    Get hospital by ID
 * @route   GET /api/v1/hospitals/:id
 * @access  Private
 */
exports.getHospitalById = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id)
      .populate('administrator', 'name email phone')
      .populate('staff.user', 'name phone');

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    res.status(200).json({ success: true, hospital });
  } catch (error) {
    console.error('Get hospital error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching hospital' });
  }
};

/**
 * @desc    Update hospital
 * @route   PUT /api/v1/hospitals/:id
 * @access  Private (authority, hospital)
 */
exports.updateHospital = async (req, res) => {
  try {
    const hospital = await Hospital.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    res.status(200).json({ success: true, message: 'Hospital updated successfully', hospital });
  } catch (error) {
    console.error('Update hospital error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating hospital' });
  }
};

/**
 * @desc    Delete hospital
 * @route   DELETE /api/v1/hospitals/:id
 * @access  Private (authority)
 */
exports.deleteHospital = async (req, res) => {
  try {
    const hospital = await Hospital.findByIdAndDelete(req.params.id);

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    res.status(200).json({ success: true, message: 'Hospital deleted successfully' });
  } catch (error) {
    console.error('Delete hospital error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error deleting hospital' });
  }
};

/**
 * @desc    Update bed availability
 * @route   PUT /api/v1/hospitals/:id/beds
 * @access  Private (authority, hospital)
 */
exports.updateBedAvailability = async (req, res) => {
  try {
    const { availableBeds } = req.body;

    if (availableBeds === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide available beds count' });
    }

    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    await hospital.updateBeds(availableBeds, undefined);

    // Emit bed availability change event
    socketEmitter.emitHospitalBedsUpdated(hospital);

    res.status(200).json({ success: true, message: 'Bed availability updated successfully', hospital });
  } catch (error) {
    console.error('Update beds error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating bed availability' });
  }
};

/**
 * @desc    Update ICU availability
 * @route   PUT /api/v1/hospitals/:id/icu
 * @access  Private (authority, hospital)
 */
exports.updateICUAvailability = async (req, res) => {
  try {
    const { icuBedsAvailable } = req.body;

    if (icuBedsAvailable === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide ICU beds available count' });
    }

    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    await hospital.updateBeds(undefined, icuBedsAvailable);

    // Emit ICU bed availability change event
    socketEmitter.emitHospitalBedsUpdated(hospital);

    res.status(200).json({ success: true, message: 'ICU bed availability updated successfully', hospital });
  } catch (error) {
    console.error('Update ICU error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating ICU availability' });
  }
};

/**
 * @desc    Update readiness status
 * @route   PUT /api/v1/hospitals/:id/readiness
 * @access  Private (authority, hospital)
 */
exports.updateReadinessStatus = async (req, res) => {
  try {
    const { readinessStatus, reason } = req.body;

    if (!readinessStatus) {
      return res.status(400).json({ success: false, message: 'Please provide readiness status' });
    }

    const hospital = await Hospital.findByIdAndUpdate(
      req.params.id,
      { 
        readinessStatus,
        $push: {
          statusHistory: {
            status: readinessStatus,
            changedBy: req.user.id,
            reason,
            changedAt: Date.now()
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    // Emit readiness status change event
    socketEmitter.emitHospitalReadinessChanged(hospital);

    res.status(200).json({ success: true, message: 'Readiness status updated successfully', hospital });
  } catch (error) {
    console.error('Update readiness error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating readiness status' });
  }
};

/**
 * @desc    Receive pre-arrival alert
 * @route   POST /api/v1/hospitals/:id/pre-arrival-alert
 * @access  Private (authority, paramedic)
 */
exports.receivePreArrivalAlert = async (req, res) => {
  try {
    const { dispatchId, patientCondition, estimatedArrival, specialRequirements } = req.body;

    if (!dispatchId || !patientCondition || !estimatedArrival) {
      return res.status(400).json({ success: false, message: 'Please provide dispatch ID, patient condition, and estimated arrival' });
    }

    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    // TODO: Send notification to hospital staff
    // TODO: Store pre-arrival alert in database

    res.status(200).json({
      success: true,
      message: 'Pre-arrival alert sent successfully',
      alert: {
        hospital: hospital.name,
        dispatchId,
        patientCondition,
        estimatedArrival,
        specialRequirements
      }
    });
  } catch (error) {
    console.error('Pre-arrival alert error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error sending pre-arrival alert' });
  }
};

/**
 * @desc    Get nearest hospitals
 * @route   GET /api/v1/hospitals/nearest
 * @access  Private
 */
exports.getNearestHospitals = async (req, res) => {
  try {
    const { longitude, latitude, limit = 5, requireBeds, requireICU, specialization } = req.query;

    if (!longitude || !latitude) {
      return res.status(400).json({ success: false, message: 'Please provide longitude and latitude' });
    }

    const options = {};
    if (requireBeds) options.requireBeds = true;
    if (requireICU) options.requireICU = true;
    if (specialization) options.specialization = specialization;

    const hospitals = await Hospital.findNearest(
      parseFloat(longitude),
      parseFloat(latitude),
      parseInt(limit),
      options
    );

    res.status(200).json({ success: true, count: hospitals.length, hospitals });
  } catch (error) {
    console.error('Get nearest hospitals error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching nearest hospitals' });
  }
};

/**
 * @desc    Get hospitals with available beds
 * @route   GET /api/v1/hospitals/with-beds
 * @access  Private
 */
exports.getHospitalsWithBeds = async (req, res) => {
  try {
    const { minBeds = 1 } = req.query;

    const hospitals = await Hospital.findWithAvailableBeds(parseInt(minBeds));

    res.status(200).json({ success: true, count: hospitals.length, hospitals });
  } catch (error) {
    console.error('Get hospitals with beds error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching hospitals' });
  }
};

/**
 * @desc    Get hospitals with ICU
 * @route   GET /api/v1/hospitals/with-icu
 * @access  Private
 */
exports.getHospitalsWithICU = async (req, res) => {
  try {
    const { minICUBeds = 1 } = req.query;

    const hospitals = await Hospital.findWithICU(parseInt(minICUBeds));

    res.status(200).json({ success: true, count: hospitals.length, hospitals });
  } catch (error) {
    console.error('Get hospitals with ICU error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching hospitals' });
  }
};

/**
 * @desc    Admit patient
 * @route   POST /api/v1/hospitals/:id/admit
 * @access  Private (hospital)
 */
exports.admitPatient = async (req, res) => {
  try {
    const { requireICU } = req.body;

    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    await hospital.admitPatient(requireICU);

    res.status(200).json({ success: true, message: 'Patient admitted successfully', hospital });
  } catch (error) {
    console.error('Admit patient error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error admitting patient' });
  }
};

/**
 * @desc    Discharge patient
 * @route   POST /api/v1/hospitals/:id/discharge
 * @access  Private (hospital)
 */
exports.dischargePatient = async (req, res) => {
  try {
    const { wasInICU } = req.body;

    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    await hospital.dischargePatient(wasInICU);

    res.status(200).json({ success: true, message: 'Patient discharged successfully', hospital });
  } catch (error) {
    console.error('Discharge patient error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error discharging patient' });
  }
};

/**
 * @desc    Update waiting time
 * @route   PUT /api/v1/hospitals/:id/waiting-time
 * @access  Private (hospital)
 */
exports.updateWaitingTime = async (req, res) => {
  try {
    const { emergency, general } = req.body;

    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    await hospital.updateWaitingTime(emergency, general);

    res.status(200).json({ success: true, message: 'Waiting time updated successfully', hospital });
  } catch (error) {
    console.error('Update waiting time error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating waiting time' });
  }
};

/**
 * @desc    Get hospital statistics
 * @route   GET /api/v1/hospitals/:id/statistics
 * @access  Private
 */
exports.getHospitalStatistics = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    const statistics = {
      occupancyRate: hospital.occupancyRate,
      icuOccupancyRate: hospital.icuOccupancyRate,
      availableBeds: hospital.availableBeds,
      totalBeds: hospital.totalBeds,
      icuBedsAvailable: hospital.icuBeds.available,
      icuBedsTotal: hospital.icuBeds.total,
      readinessStatus: hospital.readinessStatus,
      waitingTime: hospital.waitingTime,
      recentOccupancy: hospital.bedOccupancyHistory.slice(-7)
    };

    res.status(200).json({ success: true, statistics });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching statistics' });
  }
};

/**
 * @desc    Search hospitals
 * @route   GET /api/v1/hospitals/search
 * @access  Private
 */
exports.searchHospitals = async (req, res) => {
  try {
    const { q, city, specialization } = req.query;

    const query = {};

    if (q) {
      query.$or = [
        { name: new RegExp(q, 'i') },
        { 'location.address.street': new RegExp(q, 'i') }
      ];
    }

    if (city) {
      query['location.address.city'] = new RegExp(city, 'i');
    }

    if (specialization) {
      query.specializations = specialization;
    }

    const hospitals = await Hospital.find(query).limit(20);

    res.status(200).json({ success: true, count: hospitals.length, hospitals });
  } catch (error) {
    console.error('Search hospitals error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error searching hospitals' });
  }
};

/**
 * @desc    Update bed availability
 * @route   PUT /api/v1/hospitals/:id/beds
 * @access  Private (hospital staff)
 */
exports.updateBedAvailability = async (req, res) => {
  try {
    const { hospitalId } = req.params;
    const { availableBeds, action } = req.body;

    if (!hospitalId) {
      return res.status(400).json({ success: false, message: 'Hospital ID is required' });
    }

    const hospital = await Hospital.findById(hospitalId);
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    // Validate action-based updates
    if (action === 'occupy') {
      if (hospital.availableBeds <= 0) {
        return res.status(400).json({ success: false, message: 'No beds available' });
      }
      hospital.availableBeds -= 1;
    } else if (action === 'release') {
      if (hospital.availableBeds >= hospital.totalBeds) {
        return res.status(400).json({ success: false, message: 'Cannot release bed, all beds are available' });
      }
      hospital.availableBeds += 1;
    } else if (typeof availableBeds === 'number') {
      // Direct update
      if (availableBeds < 0 || availableBeds > hospital.totalBeds) {
        return res.status(400).json({ success: false, message: `Available beds must be between 0 and ${hospital.totalBeds}` });
      }
      hospital.availableBeds = availableBeds;
    }

    const occupiedBeds = hospital.totalBeds - hospital.availableBeds;
    const occupancyRate = ((occupiedBeds / hospital.totalBeds) * 100).toFixed(2);

    await hospital.save();

    // Emit real-time update
    socketEmitter.emitHospitalBedUpdate(hospitalId, {
      availableBeds: hospital.availableBeds,
      totalBeds: hospital.totalBeds,
      occupiedBeds,
      occupancyRate: parseFloat(occupancyRate)
    });

    res.status(200).json({
      success: true,
      message: 'Bed availability updated',
      beds: {
        available: hospital.availableBeds,
        total: hospital.totalBeds,
        occupied: occupiedBeds,
        occupancyRate: parseFloat(occupancyRate)
      }
    });
  } catch (error) {
    console.error('Update bed availability error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating bed availability' });
  }
};

/**
 * @desc    Update ICU availability
 * @route   PUT /api/v1/hospitals/:id/icu
 * @access  Private (hospital staff)
 */
exports.updateICUAvailability = async (req, res) => {
  try {
    const { hospitalId } = req.params;
    const { availableICUBeds, action } = req.body;

    if (!hospitalId) {
      return res.status(400).json({ success: false, message: 'Hospital ID is required' });
    }

    const hospital = await Hospital.findById(hospitalId);
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    // Validate action-based updates
    if (action === 'occupy') {
      if (hospital.icuBeds.available <= 0) {
        return res.status(400).json({ success: false, message: 'No ICU beds available' });
      }
      hospital.icuBeds.available -= 1;
    } else if (action === 'release') {
      if (hospital.icuBeds.available >= hospital.icuBeds.total) {
        return res.status(400).json({ success: false, message: 'Cannot release ICU bed, all ICU beds are available' });
      }
      hospital.icuBeds.available += 1;
    } else if (typeof availableICUBeds === 'number') {
      // Direct update
      if (availableICUBeds < 0 || availableICUBeds > hospital.icuBeds.total) {
        return res.status(400).json({ success: false, message: `Available ICU beds must be between 0 and ${hospital.icuBeds.total}` });
      }
      hospital.icuBeds.available = availableICUBeds;
    }

    const occupiedICUBeds = hospital.icuBeds.total - hospital.icuBeds.available;
    const icuOccupancyRate = hospital.icuBeds.total > 0 ? ((occupiedICUBeds / hospital.icuBeds.total) * 100).toFixed(2) : 0;

    await hospital.save();

    // Emit real-time update
    socketEmitter.emitHospitalICUUpdate(hospitalId, {
      availableICUBeds: hospital.icuBeds.available,
      totalICUBeds: hospital.icuBeds.total,
      occupiedICUBeds,
      icuOccupancyRate: parseFloat(icuOccupancyRate)
    });

    res.status(200).json({
      success: true,
      message: 'ICU availability updated',
      icu: {
        available: hospital.icuBeds.available,
        total: hospital.icuBeds.total,
        occupied: occupiedICUBeds,
        occupancyRate: parseFloat(icuOccupancyRate)
      }
    });
  } catch (error) {
    console.error('Update ICU availability error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating ICU availability' });
  }
};

/**
 * @desc    Update hospital readiness status
 * @route   PUT /api/v1/hospitals/:id/readiness
 * @access  Private (hospital admin)
 */
exports.updateReadinessStatus = async (req, res) => {
  try {
    const { hospitalId } = req.params;
    const { status, reason } = req.body;

    if (!hospitalId) {
      return res.status(400).json({ success: false, message: 'Hospital ID is required' });
    }

    if (!status || !['ready', 'limited', 'overloaded', 'closed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid readiness status. Must be: ready, limited, overloaded, or closed' });
    }

    const hospital = await Hospital.findById(hospitalId);
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    const previousStatus = hospital.readinessStatus;
    hospital.readinessStatus = status;

    await hospital.save();

    // Emit real-time update
    socketEmitter.emitHospitalReadinessUpdate(hospitalId, {
      status,
      previousStatus,
      reason: reason || '',
      timestamp: new Date(),
      beds: {
        available: hospital.availableBeds,
        total: hospital.totalBeds
      },
      icu: {
        available: hospital.icuBeds.available,
        total: hospital.icuBeds.total
      }
    });

    res.status(200).json({
      success: true,
      message: 'Hospital readiness status updated',
      readiness: {
        status,
        previousStatus,
        reason: reason || '',
        timestamp: new Date()
      }
    });
  } catch (error) {
    console.error('Update readiness status error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error updating readiness status' });
  }
};

/**
 * @desc    Get hospital status with all details
 * @route   GET /api/v1/hospitals/:id/status
 * @access  Private
 */
exports.getHospitalStatus = async (req, res) => {
  try {
    const { hospitalId } = req.params;

    if (!hospitalId) {
      return res.status(400).json({ success: false, message: 'Hospital ID is required' });
    }

    const hospital = await Hospital.findById(hospitalId).select(
      'name location availableBeds totalBeds icuBeds readinessStatus facilities specializations'
    );

    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }

    const occupiedBeds = hospital.totalBeds - hospital.availableBeds;
    const occupancyRate = ((occupiedBeds / hospital.totalBeds) * 100).toFixed(2);

    const occupiedICUBeds = hospital.icuBeds.total - hospital.icuBeds.available;
    const icuOccupancyRate = hospital.icuBeds.total > 0 ? ((occupiedICUBeds / hospital.icuBeds.total) * 100).toFixed(2) : 0;

    // Determine readiness based on occupancy
    let calculatedReadiness = 'ready';
    if (hospital.readinessStatus === 'closed') {
      calculatedReadiness = 'closed';
    } else if (occupancyRate >= 90) {
      calculatedReadiness = 'overloaded';
    } else if (occupancyRate >= 75) {
      calculatedReadiness = 'limited';
    }

    res.status(200).json({
      success: true,
      hospital: {
        _id: hospital._id,
        name: hospital.name,
        location: hospital.location.address,
        beds: {
          available: hospital.availableBeds,
          total: hospital.totalBeds,
          occupied: occupiedBeds,
          occupancyRate: parseFloat(occupancyRate)
        },
        icu: {
          available: hospital.icuBeds.available,
          total: hospital.icuBeds.total,
          occupied: occupiedICUBeds,
          occupancyRate: parseFloat(icuOccupancyRate)
        },
        readiness: hospital.readinessStatus,
        calculatedReadiness,
        facilities: hospital.facilities,
        specializations: hospital.specializations
      }
    });
  } catch (error) {
    console.error('Get hospital status error:', error);
    res.status(500).json({ success: false, message: error.message || 'Error fetching hospital status' });
  }
};