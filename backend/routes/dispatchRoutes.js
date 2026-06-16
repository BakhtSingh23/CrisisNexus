const express = require('express');
const router = express.Router();
const {
  createDispatch,
  getAllDispatches,
  getDispatchById,
  updateDispatch,
  deleteDispatch,
  updateDispatchStatus,
  assignHospital,
  assignAmbulance,
  getActiveDispatches,
  getDispatchesByAmbulance,
  getDispatchesByHospital,
  addCommunication,
  addTreatment,
  completeDispatch,
  cancelDispatch,
  getDispatchStatistics
} = require('../controllers/dispatchController');
const { protect, authorize } = require('../middleware/auth');

/**
 * Dispatch Routes
 * Base URL: /api/v1/dispatches
 */

// Authority-only routes (dispatch management)

/**
 * @route   POST /api/v1/dispatches
 * @desc    Create a new dispatch (assign ambulance to incident)
 * @access  Private (authority only)
 * @body    { incident, ambulance, priority }
 */
router.post('/', protect, authorize('authority'), createDispatch);

/**
 * @route   GET /api/v1/dispatches
 * @desc    Get all dispatches with filtering
 * @access  Private (authority, paramedic, hospital)
 * @query   status, priority, ambulance, hospital, page, limit
 */
router.get('/', protect, authorize('authority', 'paramedic', 'hospital'), getAllDispatches);

/**
 * @route   GET /api/v1/dispatches/active
 * @desc    Get all active dispatches
 * @access  Private (authority, paramedic)
 */
router.get('/active', protect, authorize('authority', 'paramedic'), getActiveDispatches);

/**
 * @route   GET /api/v1/dispatches/statistics
 * @desc    Get dispatch statistics (response times, completion rates)
 * @access  Private (authority only)
 * @query   startDate, endDate
 */
router.get('/statistics', protect, authorize('authority'), getDispatchStatistics);

/**
 * @route   GET /api/v1/dispatches/ambulance/:ambulanceId
 * @desc    Get dispatches for a specific ambulance
 * @access  Private (authority, paramedic)
 */
router.get('/ambulance/:ambulanceId', protect, authorize('authority', 'paramedic'), getDispatchesByAmbulance);

/**
 * @route   GET /api/v1/dispatches/hospital/:hospitalId
 * @desc    Get dispatches for a specific hospital
 * @access  Private (authority, hospital)
 */
router.get('/hospital/:hospitalId', protect, authorize('authority', 'hospital'), getDispatchesByHospital);

/**
 * @route   GET /api/v1/dispatches/:id
 * @desc    Get single dispatch by ID
 * @access  Private (authority, paramedic, hospital)
 */
router.get('/:id', protect, authorize('authority', 'paramedic', 'hospital'), getDispatchById);

/**
 * @route   PUT /api/v1/dispatches/:id
 * @desc    Update dispatch details
 * @access  Private (authority only)
 */
router.put('/:id', protect, authorize('authority'), updateDispatch);

/**
 * @route   DELETE /api/v1/dispatches/:id
 * @desc    Delete a dispatch
 * @access  Private (authority only)
 */
router.delete('/:id', protect, authorize('authority'), deleteDispatch);

// Status update routes

/**
 * @route   PUT /api/v1/dispatches/:id/status
 * @desc    Update dispatch status
 * @access  Private (authority, paramedic)
 * @body    { status, location }
 */
router.put('/:id/status', protect, authorize('authority', 'paramedic'), updateDispatchStatus);

/**
 * @route   PUT /api/v1/dispatches/:id/assign-hospital
 * @desc    Assign hospital to dispatch
 * @access  Private (authority, paramedic)
 * @body    { hospitalId }
 */
router.put('/:id/assign-hospital', protect, authorize('authority', 'paramedic'), assignHospital);

/**
 * @route   PUT /api/v1/dispatches/:id/assign-ambulance
 * @desc    Reassign ambulance to dispatch
 * @access  Private (authority only)
 * @body    { ambulanceId }
 */
router.put('/:id/assign-ambulance', protect, authorize('authority'), assignAmbulance);

/**
 * @route   PUT /api/v1/dispatches/:id/complete
 * @desc    Mark dispatch as completed
 * @access  Private (authority, paramedic)
 */
router.put('/:id/complete', protect, authorize('authority', 'paramedic'), completeDispatch);

/**
 * @route   PUT /api/v1/dispatches/:id/cancel
 * @desc    Cancel a dispatch
 * @access  Private (authority only)
 * @body    { reason }
 */
router.put('/:id/cancel', protect, authorize('authority'), cancelDispatch);

// Communication and treatment routes

/**
 * @route   POST /api/v1/dispatches/:id/communication
 * @desc    Add communication log entry
 * @access  Private (authority, paramedic)
 * @body    { from, to, message, messageType }
 */
router.post('/:id/communication', protect, authorize('authority', 'paramedic'), addCommunication);

/**
 * @route   POST /api/v1/dispatches/:id/treatment
 * @desc    Log treatment provided
 * @access  Private (paramedic only)
 * @body    { type, notes }
 */
router.post('/:id/treatment', protect, authorize('paramedic'), addTreatment);

module.exports = router;