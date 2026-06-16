/**
 * Contact Messages Controller
 * Stores messages submitted via the Contact Us form into the JSON database.
 */

const fs = require('fs');
const path = require('path');

const MESSAGES_FILE = path.join(__dirname, '..', 'data', 'contactMessages.json');

// ── helpers ──────────────────────────────────────────────────────────────────

function generateId() {
  return 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function loadMessages() {
  try {
    if (!fs.existsSync(MESSAGES_FILE)) {
      fs.writeFileSync(MESSAGES_FILE, JSON.stringify([], null, 2));
      return [];
    }
    return JSON.parse(fs.readFileSync(MESSAGES_FILE, 'utf-8')) || [];
  } catch (err) {
    console.error('contactController: error loading messages', err.message);
    return [];
  }
}

function saveMessages(messages) {
  try {
    fs.writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2));
  } catch (err) {
    console.error('contactController: error saving messages', err.message);
  }
}

// ── controllers ──────────────────────────────────────────────────────────────

/**
 * @desc    Submit a contact message
 * @route   POST /api/v1/contact
 * @access  Private (authenticated users)
 */
exports.submitMessage = (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !name.trim())    return res.status(400).json({ success: false, message: 'Name is required.' });
    if (!email || !email.trim())  return res.status(400).json({ success: false, message: 'Email is required.' });
    if (!message || !message.trim()) return res.status(400).json({ success: false, message: 'Message is required.' });

    const messages = loadMessages();
    const newMsg = {
      _id: generateId(),
      name: name.trim(),
      email: email.trim(),
      subject: subject ? subject.trim() : '(no subject)',
      message: message.trim(),
      userId: req.user ? req.user.id : null,
      status: 'unread',
      createdAt: new Date().toISOString()
    };

    messages.push(newMsg);
    saveMessages(messages);

    console.log(`[Contact] New message from ${newMsg.email} — "${newMsg.subject}"`);

    return res.status(201).json({
      success: true,
      message: 'Your message has been received. Our team will respond within 24 hours.',
      data: { id: newMsg._id, createdAt: newMsg.createdAt }
    });
  } catch (err) {
    console.error('contactController.submitMessage error:', err);
    return res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
};

/**
 * @desc    Get all contact messages (admin / authority view)
 * @route   GET /api/v1/contact
 * @access  Private (authority / admin only)
 */
exports.getAllMessages = (req, res) => {
  try {
    const messages = loadMessages();
    // newest first
    const sorted = [...messages].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.status(200).json({ success: true, count: sorted.length, data: sorted });
  } catch (err) {
    console.error('contactController.getAllMessages error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};

/**
 * @desc    Mark a message as read
 * @route   PATCH /api/v1/contact/:id/read
 * @access  Private (authority / admin only)
 */
exports.markRead = (req, res) => {
  try {
    const messages = loadMessages();
    const idx = messages.findIndex(m => m._id === req.params.id);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Message not found.' });
    messages[idx].status = 'read';
    messages[idx].readAt = new Date().toISOString();
    saveMessages(messages);
    return res.status(200).json({ success: true, data: messages[idx] });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
};
