const express = require('express');
const router = express.Router();
const {
  createAmbulance,
  getAllAmbulances,
  getAmbulanceById,
  updateAmbulance,
  deleteAmbulance,
  updateLocation,
  updateAvailabilityStatus,
  getAvailableAmbulances,
  getNearestAmbulances,
  assignToIncident,
  completeAssignment,
  updateEquipment,
  getAmbulanceHistory,
  updateFuelLevel,
  getAmbulancesByParamedic
} = require('../controllers/ambulanceController');
const { protect, authorize } = require('../middleware/auth');

/**
 * Ambulance Routes
 * Base URL: /api/v1/ambulances
 */

// Public read routes for authorized users

/**
 * @route   GET /api/v1/ambulances
 * @desc    Get all ambulances with filtering
 * @access  Private (authority, paramedic)
 * @query   availabilityStatus, vehicleType, page, limit
 */
router.get('/', protect, authorize('authority', 'paramedic'), getAllAmbulances);

/**
 * @route   GET /api/v1/ambulances/available
 * @desc    Get all available ambulances
 * @access  Private (authority, paramedic)
 * @query   vehicleType
 */
router.get('/available', protect, authorize('authority', 'paramedic'), getAvailableAmbulances);

/**
 * @route   GET /api/v1/ambulances/nearest
 * @desc    Get nearest available ambulances to a location
 * @access  Private (authority, paramedic)
 * @query   longitude, latitude, limit, vehicleType
 */
router.get('/nearest', protect, authorize('authority', 'paramedic'), getNearestAmbulances);

/**
 * @route   GET /api/v1/ambulances/paramedic/:paramedicId
 * @desc    Get ambulances assigned to a specific paramedic
 * @access  Private (authority, paramedic)
 */
router.get('/paramedic/:paramedicId', protect, authorize('authority', 'paramedic'), getAmbulancesByParamedic);

/**
 * @route   GET /api/v1/ambulances/:id
 * @desc    Get single ambulance by ID
 * @access  Private (authority, paramedic)
 */
router.get('/:id', protect, authorize('authority', 'paramedic'), getAmbulanceById);

/**
 * @route   GET /api/v1/ambulances/:id/history
 * @desc    Get ambulance trip history
 * @access  Private (authority, paramedic)
 */
router.get('/:id/history', protect, authorize('authority', 'paramedic'), getAmbulanceHistory);

// Create and manage ambulances (authority only)

/**
 * @route   POST /api/v1/ambulances
 * @desc    Create a new ambulance record
 * @access  Private (authority only)
 * @body    { vehicleIdentifier, currentLocation, vehicleType, assignedParamedic, equipment, capacity }
 */
router.post('/', protect, authorize('authority'), createAmbulance);

/**
 * @route   PUT /api/v1/ambulances/:id
 * @desc    Update ambulance details
 * @access  Private (authority only)
 */
router.put('/:id', protect, authorize('authority'), updateAmbulance);

/**
 * @route   DELETE /api/v1/ambulances/:id
 * @desc    Delete an ambulance record
 * @access  Private (authority only)
 */
router.delete('/:id', protect, authorize('authority'), deleteAmbulance);

// Real-time updates (paramedic can update their own ambulance)

/**
 * @route   PUT /api/v1/ambulances/:id/location
 * @desc    Update ambulance location in real-time
 * @access  Private (authority, paramedic)
 * @body    { longitude, latitude, address }
 */
router.put('/:id/location', protect, authorize('authority', 'paramedic'), updateLocation);

/**
 * @route   PUT /api/v1/ambulances/:id/availability
 * @desc    Change ambulance availability status
 * @access  Private (authority, paramedic)
 * @body    { availabilityStatus }
 */
router.put('/:id/availability', protect, authorize('authority', 'paramedic'), updateAvailabilityStatus);

/**
 * @route   PUT /api/v1/ambulances/:id/fuel
 * @desc    Update fuel level
 * @access  Private (authority, paramedic)
 * @body    { fuelLevel }
 */
router.put('/:id/fuel', protect, authorize('authority', 'paramedic'), updateFuelLevel);

/**
 * @route   PUT /api/v1/ambulances/:id/equipment
 * @desc    Update equipment status
 * @access  Private (authority, paramedic)
 * @body    { equipmentName, status }
 */
router.put('/:id/equipment', protect, authorize('authority', 'paramedic'), updateEquipment);

// Assignment management

/**
 * @route   PUT /api/v1/ambulances/:id/assign
 * @desc    Assign ambulance to an incident
 * @access  Private (authority only)
 * @body    { incidentId }
 */
router.put('/:id/assign', protect, authorize('authority'), assignToIncident);

/**
 * @route   PUT /api/v1/ambulances/:id/complete-assignment
 * @desc    Complete current assignment and make available
 * @access  Private (authority, paramedic)
 */
router.put('/:id/complete-assignment', protect, authorize('authority', 'paramedic'), completeAssignment);

module.exports = router;