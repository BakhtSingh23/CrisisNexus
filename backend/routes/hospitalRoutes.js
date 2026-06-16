const express = require('express');
const router = express.Router();
const {
  createHospital,
  getAllHospitals,
  getHospitalById,
  updateHospital,
  deleteHospital,
  updateBedAvailability,
  updateICUAvailability,
  updateReadinessStatus,
  getHospitalStatus,
  receivePreArrivalAlert,
  getNearestHospitals,
  getHospitalsWithBeds,
  getHospitalsWithICU,
  admitPatient,
  dischargePatient,
  updateWaitingTime,
  getHospitalStatistics,
  searchHospitals
} = require('../controllers/hospitalController');
const { protect, authorize } = require('../middleware/auth');

/**
 * Hospital Routes
 * Base URL: /api/v1/hospitals
 * NOTE: Routes with specific paths (like /search, /nearest) must come BEFORE generic /:id routes
 */

// Param validation - ensure :id is a valid ObjectId
router.param('id', (req, res, next, id) => {
  // Check if it's a valid MongoDB ObjectId
  if (!id.match(/^[0-9a-fA-F]{24}$/)) {
    return res.status(400).json({ success: false, message: 'Invalid hospital ID format' });
  }
  next();
});

// Public read routes (for emergency services)

/**
 * @route   GET /api/v1/hospitals
 * @desc    Get all hospitals with filtering
 * @access  Private (authority, paramedic)
 * @query   readinessStatus, specialization, city, page, limit
 */
router.get('/', protect, authorize('authority', 'paramedic', 'hospital'), getAllHospitals);

/**
 * @route   GET /api/v1/hospitals/search
 * @desc    Search hospitals by name or location
 * @access  Private (authority, paramedic)
 * @query   q (search query), city, specialization
 */
router.get('/search', protect, authorize('authority', 'paramedic'), searchHospitals);

/**
 * @route   GET /api/v1/hospitals/nearest
 * @desc    Get nearest hospitals to a location
 * @access  Private (authority, paramedic)
 * @query   longitude, latitude, limit, requireBeds, requireICU, specialization
 */
router.get('/nearest', protect, authorize('authority', 'paramedic'), getNearestHospitals);

/**
 * @route   GET /api/v1/hospitals/with-beds
 * @desc    Get hospitals with available beds
 * @access  Private (authority, paramedic)
 * @query   minBeds
 */
router.get('/with-beds', protect, authorize('authority', 'paramedic'), getHospitalsWithBeds);

/**
 * @route   GET /api/v1/hospitals/with-icu
 * @desc    Get hospitals with available ICU beds
 * @access  Private (authority, paramedic)
 * @query   minICUBeds
 */
router.get('/with-icu', protect, authorize('authority', 'paramedic'), getHospitalsWithICU);

// Hospital management (authority and hospital admins)

/**
 * @route   POST /api/v1/hospitals
 * @desc    Create a new hospital record
 * @access  Private (authority only)
 * @body    { name, location, totalBeds, icuBeds, specializations, facilities, emergencyContact }
 */
router.post('/', protect, authorize('authority'), createHospital);

// Routes with specific ID subpaths (MUST come BEFORE generic /:id routes)

/**
 * @route   GET /api/v1/hospitals/:id/statistics
 * @desc    Get hospital statistics (occupancy, admissions, etc.)
 * @access  Private (authority, hospital)
 */
router.get('/:id/statistics', protect, authorize('authority', 'hospital'), getHospitalStatistics);

/**
 * @route   GET /api/v1/hospitals/:id/status
 * @desc    Get current hospital status (beds, ICU, readiness)
 * @access  Private (authority, paramedic, hospital)
 */
router.get('/:id/status', protect, authorize('authority', 'paramedic', 'hospital'), getHospitalStatus);

/**
 * @route   PUT /api/v1/hospitals/:id/beds
 * @desc    Update bed availability
 * @access  Private (authority, hospital)
 * @body    { availableBeds }
 */
router.put('/:id/beds', protect, authorize('authority', 'hospital'), updateBedAvailability);

/**
 * @route   PUT /api/v1/hospitals/:id/icu
 * @desc    Update ICU bed availability
 * @access  Private (authority, hospital)
 * @body    { icuBedsAvailable }
 */
router.put('/:id/icu', protect, authorize('authority', 'hospital'), updateICUAvailability);

/**
 * @route   PUT /api/v1/hospitals/:id/readiness
 * @desc    Update hospital readiness status
 * @access  Private (authority, hospital)
 * @body    { readinessStatus, reason }
 */
router.put('/:id/readiness', protect, authorize('authority', 'hospital'), updateReadinessStatus);

/**
 * @route   PUT /api/v1/hospitals/:id/waiting-time
 * @desc    Update waiting time estimates
 * @access  Private (hospital only)
 * @body    { emergency, general }
 */
router.put('/:id/waiting-time', protect, authorize('hospital'), updateWaitingTime);

/**
 * @route   POST /api/v1/hospitals/:id/admit
 * @desc    Admit a patient (reduces available beds)
 * @access  Private (hospital only)
 * @body    { requireICU }
 */
router.post('/:id/admit', protect, authorize('hospital'), admitPatient);

/**
 * @route   POST /api/v1/hospitals/:id/discharge
 * @desc    Discharge a patient (increases available beds)
 * @access  Private (hospital only)
 * @body    { wasInICU }
 */
router.post('/:id/discharge', protect, authorize('hospital'), dischargePatient);

/**
 * @route   POST /api/v1/hospitals/:id/pre-arrival-alert
 * @desc    Send pre-arrival alert to hospital
 * @access  Private (authority, paramedic)
 * @body    { dispatchId, patientCondition, estimatedArrival, specialRequirements }
 */
router.post('/:id/pre-arrival-alert', protect, authorize('authority', 'paramedic'), receivePreArrivalAlert);

// Generic ID routes (MUST come AFTER specific subpath routes)

/**
 * @route   GET /api/v1/hospitals/:id
 * @desc    Get single hospital by ID
 * @access  Private (authority, paramedic, hospital)
 */
router.get('/:id', protect, authorize('authority', 'paramedic', 'hospital'), getHospitalById);

/**
 * @route   PUT /api/v1/hospitals/:id
 * @desc    Update hospital details
 * @access  Private (authority, hospital)
 */
router.put('/:id', protect, authorize('authority', 'hospital'), updateHospital);

/**
 * @route   DELETE /api/v1/hospitals/:id
 * @desc    Delete a hospital record
 * @access  Private (authority only)
 */
router.delete('/:id', protect, authorize('authority'), deleteHospital);

module.exports = router;