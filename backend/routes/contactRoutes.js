const express = require('express');
const router = express.Router();
const { submitMessage, getAllMessages, markRead } = require('../controllers/contactController');
const { protect, authorize } = require('../middleware/auth');

/**
 * Contact Routes
 * Base URL: /api/v1/contact
 */

// Submit a contact message — any authenticated user
router.post('/', protect, submitMessage);

// Get all messages — authority / admin only
router.get('/', protect, authorize('authority', 'admin'), getAllMessages);

// Mark a message as read
router.patch('/:id/read', protect, authorize('authority', 'admin'), markRead);

module.exports = router;
