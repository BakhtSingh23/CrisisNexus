const express = require('express');
const router = express.Router();
const {
  createIncident,
  getAllIncidents,
  getIncidentById,
  updateIncident,
  deleteIncident,
  verifyIncident,
  dispatchIncident,
  completeIncident,
  cancelIncident,
  getNearbyIncidents,
  getActiveIncidents,
  getIncidentsByStatus,
  addIncidentNote,
  uploadIncidentImages,
  updateIncidentStatus,
  getMyIncidents
} = require('../controllers/incidentController');
const { protect, authorize } = require('../middleware/auth');

/**
 * Incident Routes
 * Base URL: /api/v1/incidents
 */

// Public routes (any authenticated user can report)

/**
 * @route   POST /api/v1/incidents
 * @desc    Report a new incident
 * @access  Private (any authenticated user)
 * @body    { incidentType, severityLevel, location, description, victimCount }
 */
router.post('/', protect, createIncident);

/**
 * @route   GET /api/v1/incidents
 * @desc    Get all incidents with filtering and pagination
 * @access  Private
 * @query   status, severityLevel, incidentType, page, limit
 */
router.get('/', protect, getAllIncidents);

/**
 * @route   GET /api/v1/incidents/my-incidents
 * @desc    Get current user's incidents
 * @access  Private
 */
router.get('/my-incidents', protect, getMyIncidents);

/**
 * @route   GET /api/v1/incidents/active
 * @desc    Get all active incidents
 * @access  Private (authority, paramedic)
 */
router.get('/active', protect, authorize('authority', 'paramedic', 'hospital'), getActiveIncidents);

/**
 * @route   GET /api/v1/incidents/nearby
 * @desc    Get nearby incidents based on location
 * @access  Private (authority, paramedic)
 * @query   longitude, latitude, radius (in meters)
 */
router.get('/nearby', protect, authorize('authority', 'paramedic'), getNearbyIncidents);

/**
 * @route   GET /api/v1/incidents/status/:status
 * @desc    Get incidents by status
 * @access  Private (authority, paramedic)
 * @param   status - reported, verified, dispatched, in_progress, completed
 */
router.get('/status/:status', protect, authorize('authority', 'paramedic'), getIncidentsByStatus);

/**
 * @route   GET /api/v1/incidents/:id
 * @desc    Get single incident by ID
 * @access  Private
 */
router.get('/:id', protect, getIncidentById);

/**
 * @route   PUT /api/v1/incidents/:id
 * @desc    Update incident details
 * @access  Private (authority only)
 */
router.put('/:id', protect, authorize('authority'), updateIncident);

/**
 * @route   DELETE /api/v1/incidents/:id
 * @desc    Delete an incident
 * @access  Private (authority only)
 */
router.delete('/:id', protect, authorize('authority'), deleteIncident);

// Status update routes (restricted to authority)

/**
 * @route   PUT /api/v1/incidents/:id/status
 * @desc    Update incident status
 * @access  Private (authority only)
 * @body    { status }
 */
router.put('/:id/status', protect, authorize('authority'), updateIncidentStatus);

/**
 * @route   PUT /api/v1/incidents/:id/verify
 * @desc    Verify a reported incident
 * @access  Private (authority only)
 */
router.put('/:id/verify', protect, authorize('authority'), verifyIncident);

/**
 * @route   PUT /api/v1/incidents/:id/dispatch
 * @desc    Mark incident as dispatched
 * @access  Private (authority only)
 */
router.put('/:id/dispatch', protect, authorize('authority'), dispatchIncident);

/**
 * @route   PUT /api/v1/incidents/:id/complete
 * @desc    Mark incident as completed
 * @access  Private (authority, paramedic)
 */
router.put('/:id/complete', protect, authorize('authority', 'paramedic'), completeIncident);

/**
 * @route   PUT /api/v1/incidents/:id/cancel
 * @desc    Cancel an incident
 * @access  Private (authority only)
 */
router.put('/:id/cancel', protect, authorize('authority'), cancelIncident);

/**
 * @route   POST /api/v1/incidents/:id/notes
 * @desc    Add a note to an incident
 * @access  Private (authority, paramedic)
 * @body    { content }
 */
router.post('/:id/notes', protect, authorize('authority', 'paramedic'), addIncidentNote);

/**
 * @route   POST /api/v1/incidents/:id/images
 * @desc    Upload images for an incident
 * @access  Private
 * @body    FormData with images
 */
router.post('/:id/images', protect, uploadIncidentImages);

module.exports = router;