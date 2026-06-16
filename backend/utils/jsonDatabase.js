/**
 * Fallback JSON Database for Development
 * Used when MongoDB connection fails
 * Stores data in JSON files locally
 */

const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, '..', 'data');
const INCIDENTS_FILE = path.join(DB_DIR, 'incidents.json');
const USERS_FILE = path.join(DB_DIR, 'users.json');

// Ensure data directory exists
function ensureDataDir() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
    console.log(`✅ Created data directory: ${DB_DIR}`);
  }
}

// Load incidents from JSON file
function loadIncidents() {
  try {
    ensureDataDir();
    if (!fs.existsSync(INCIDENTS_FILE)) {
      fs.writeFileSync(INCIDENTS_FILE, JSON.stringify([], null, 2));
      return [];
    }
    const data = fs.readFileSync(INCIDENTS_FILE, 'utf-8');
    return JSON.parse(data) || [];
  } catch (error) {
    console.error('Error loading incidents:', error.message);
    return [];
  }
}

// Save incidents to JSON file
function saveIncidents(incidents) {
  try {
    ensureDataDir();
    fs.writeFileSync(INCIDENTS_FILE, JSON.stringify(incidents, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving incidents:', error.message);
    return false;
  }
}

// Add new incident
function addIncident(incidentData) {
  const incidents = loadIncidents();
  const newIncident = {
    _id: generateId(),
    ...incidentData,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  incidents.push(newIncident);
  saveIncidents(incidents);
  return newIncident;
}

// Get all incidents
function getAllIncidents(filter = {}) {
  const incidents = loadIncidents();
  return incidents.filter(incident => {
    for (const [key, value] of Object.entries(filter)) {
      if (incident[key] !== value) return false;
    }
    return true;
  });
}

// Get incident by ID
function getIncidentById(id) {
  const incidents = loadIncidents();
  return incidents.find(incident => incident._id === id);
}

// Update incident
function updateIncident(id, updates) {
  const incidents = loadIncidents();
  const index = incidents.findIndex(incident => incident._id === id);
  if (index !== -1) {
    incidents[index] = {
      ...incidents[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    saveIncidents(incidents);
    return incidents[index];
  }
  return null;
}

// Generate simple ID
function generateId() {
  return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

module.exports = {
  loadIncidents,
  saveIncidents,
  addIncident,
  getAllIncidents,
  getIncidentById,
  updateIncident,
  ensureDataDir
};
