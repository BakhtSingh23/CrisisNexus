/**
 * JSON User Database - Fallback for authentication
 * Used when MongoDB connection fails
 */

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_DIR = path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DB_DIR, 'users.json');

// Ensure data directory exists
function ensureDataDir() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
}

// Load users from JSON file
function loadUsers() {
  try {
    ensureDataDir();
    if (!fs.existsSync(USERS_FILE)) {
      fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2));
      return [];
    }
    const data = fs.readFileSync(USERS_FILE, 'utf-8');
    return JSON.parse(data) || [];
  } catch (error) {
    console.error('Error loading users:', error.message);
    return [];
  }
}

// Save users to JSON file
function saveUsers(users) {
  try {
    ensureDataDir();
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving users:', error.message);
    return false;
  }
}

// Find user by email
async function findUserByEmail(email) {
  const users = loadUsers();
  return users.find(user => user.email === email.toLowerCase());
}

// Find user by ID
async function findUserById(id) {
  const users = loadUsers();
  return users.find(user => user._id === id);
}

// Create new user
async function createUser(userData) {
  const users = loadUsers();
  
  // Check if user exists
  if (users.find(u => u.email === userData.email.toLowerCase())) {
    throw new Error('User with this email already exists');
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(userData.password, 10);

  const newUser = {
    _id: generateId(),
    name: userData.name,
    email: userData.email.toLowerCase(),
    phone: userData.phone,
    password: hashedPassword, // Store hashed password
    role: userData.role || 'citizen',
    accountStatus: 'active',
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString()
  };

  users.push(newUser);
  saveUsers(users);
  
  return newUser;
}

// Verify password
async function verifyPassword(plainPassword, hashedPassword) {
  try {
    return await bcrypt.compare(plainPassword, hashedPassword);
  } catch (error) {
    console.error('Password verification error:', error);
    return false;
  }
}

// Update user
async function updateUser(id, updates) {
  const users = loadUsers();
  const index = users.findIndex(user => user._id === id);
  
  if (index !== -1) {
    users[index] = {
      ...users[index],
      ...updates,
      _id: users[index]._id, // Don't allow ID change
      email: users[index].email // Don't allow email change
    };
    saveUsers(users);
    return users[index];
  }
  return null;
}

// Generate simple ID
function generateId() {
  return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

module.exports = {
  loadUsers,
  saveUsers,
  findUserByEmail,
  findUserById,
  createUser,
  verifyPassword,
  updateUser,
  ensureDataDir
};
