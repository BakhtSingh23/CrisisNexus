// ============================================
// IMPORTS AND DEPENDENCIES
// ============================================

// Core dependencies
const express = require('express');
const http = require('http');  // ← ADDED: For HTTP server
const cors = require('cors');
const cookieParser = require('cookie-parser');

// Environment configuration
require('dotenv').config();

// Database connection
const { connectDB } = require('./db');

// Socket.IO initialization  // ← ADDED
const initializeSocket = require('./socket');  // ← ADDED

// Socket emitter utility
const socketEmitter = require('./utils/socketEmitter');

// Error handling middleware
const { errorHandler } = require('./middleware/errorHandler');

// ============================================
// EXPRESS APP INITIALIZATION
// ============================================

const app = express();

// ============================================
// CREATE HTTP SERVER AND SOCKET.IO  // ← ADDED SECTION
// ============================================

const server = http.createServer(app);
const io = initializeSocket(server);

// Make Socket.IO accessible throughout the app
app.set('io', io);

// ============================================
// ENVIRONMENT VARIABLES
// ============================================

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

// ============================================
// MIDDLEWARE CONFIGURATION
// ============================================

// 1. Parse JSON request bodies
app.use(express.json({ limit: '10mb' }));

// 2. Parse URL-encoded bodies
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 3. Parse cookies
app.use(cookieParser());

// 4. Enable CORS (Cross-Origin Resource Sharing)
app.use(cors({
  origin: [
    'http://localhost:3000', 
    'http://localhost:3001', 
    'http://localhost:3002',
    'http://localhost:3003',
    'http://localhost:3004',
    'http://localhost:5173'  // Vite default dev port
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 5. Logging middleware (development only)
if (NODE_ENV === 'development') {
  const morgan = require('morgan');
  app.use(morgan('dev'));
}

// ============================================
// ROOT / HEALTH CHECK ROUTE
// ============================================

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Emergency Response System API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
    status: 'OK',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: NODE_ENV,
    database: 'Connected'
  });
});

// ============================================
// API ROUTES REGISTRATION
// ============================================

// Import route modules
const authRoutes = require('./routes/authRoutes');
const incidentRoutes = require('./routes/incidentRoutes');
const ambulanceRoutes = require('./routes/ambulanceRoutes');
const hospitalRoutes = require('./routes/hospitalRoutes');
const dispatchRoutes = require('./routes/dispatchRoutes');
const contactRoutes = require('./routes/contactRoutes');

// Register routes with base paths
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/incidents', incidentRoutes);
app.use('/api/v1/ambulances', ambulanceRoutes);
app.use('/api/v1/hospitals', hospitalRoutes);
app.use('/api/v1/dispatches', dispatchRoutes);
app.use('/api/v1/contact', contactRoutes);

// API info endpoint
app.get('/api/v1', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Emergency Response System API v1',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      authentication: '/api/v1/auth',
      incidents: '/api/v1/incidents',
      ambulances: '/api/v1/ambulances',
      hospitals: '/api/v1/hospitals',
      dispatches: '/api/v1/dispatches',
      contact: '/api/v1/contact'
    }
  });
});

// ============================================
// ERROR HANDLING
// ============================================

// 1. Handle 404 - Route Not Found
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route Not Found',
    message: `Cannot ${req.method} ${req.originalUrl}`,
    path: req.originalUrl
  });
});

// 2. Global Error Handler
app.use(errorHandler);

// ============================================
// SERVER STARTUP FUNCTION
// ============================================

const startServer = async () => {
  try {
    // Step 1: Connect to MongoDB database
    console.log('');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('  Initializing Emergency Response System Backend');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    
    try {
      await connectDB();
      console.log('✅ Primary Database: MongoDB Atlas');
    } catch (dbError) {
      console.warn('⚠️  MongoDB Atlas Connection Failed');
      console.warn('💡 Falling back to local JSON storage for development...');
      
      // Initialize JSON database fallback
      const jsonDB = require('./utils/jsonDatabase');
      jsonDB.ensureDataDir();
      
      // Store in app locals so controllers can access it
      app.locals.useJsonDB = true;
      console.log('✅ Fallback Database: Local JSON Storage');
      console.log(`📁 Data Directory: ${__dirname}/data`);
    }
    
    // Step 2: Initialize Socket.IO emitter utility
    socketEmitter.setIOInstance(io);
    
    // Step 3: Start HTTP server (with Socket.IO)  // ← MODIFIED
    server.listen(PORT, () => {  // ← CHANGED: from app.listen to server.listen
      console.log('');
      console.log('╔═══════════════════════════════════════════════════════════╗');
      console.log('║                                                           ║');
      console.log('║     ✅  SERVER STARTED SUCCESSFULLY                       ║');
      console.log('║                                                           ║');
      console.log('╚═══════════════════════════════════════════════════════════╝');
      console.log('');
      console.log('📊  Server Information:');
      console.log(`    Environment:     ${NODE_ENV}`);
      console.log(`    Port:            ${PORT}`);
      console.log(`    Base URL:        http://localhost:${PORT}`);
      console.log(`    Socket.IO:       Enabled`);  // ← ADDED
      console.log('');
      console.log('🔗  Available Endpoints:');
      console.log(`    Health Check:    http://localhost:${PORT}/health`);
      console.log(`    API Info:        http://localhost:${PORT}/api/v1`);
      console.log('');
      console.log('📡  API Routes:');
      console.log(`    Auth:            http://localhost:${PORT}/api/v1/auth`);
      console.log(`    Incidents:       http://localhost:${PORT}/api/v1/incidents`);
      console.log(`    Ambulances:      http://localhost:${PORT}/api/v1/ambulances`);
      console.log(`    Hospitals:       http://localhost:${PORT}/api/v1/hospitals`);
      console.log(`    Dispatches:      http://localhost:${PORT}/api/v1/dispatches`);
      console.log(`    Contact:         http://localhost:${PORT}/api/v1/contact`);
      console.log('');
      console.log('💡  Tips:');
      console.log('    - Press Ctrl+C to stop the server');
      console.log('    - Use Postman or cURL to test API endpoints');
      console.log('    - Check /health endpoint to verify server status');
      console.log('');
      console.log('═══════════════════════════════════════════════════════════');
      console.log('');
    });

    // Handle server errors
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error('');
        console.error('❌ ERROR: Port is already in use');
        console.error(`   Port ${PORT} is being used by another process`);
        console.error('');
        console.error('💡 Solutions:');
        console.error('   1. Stop the process using this port');
        console.error('   2. Change the PORT in your .env file');
        console.error(`   3. Kill the process: lsof -ti:${PORT} | xargs kill -9`);
        console.error('');
      } else {
        console.error('');
        console.error('❌ SERVER ERROR:', error.message);
        console.error('');
      }
      process.exit(1);
    });

    // Graceful shutdown handlers
    process.on('SIGTERM', () => {
      console.log('');
      console.log('⚠️  SIGTERM signal received: closing HTTP server');
      server.close(() => {
        console.log('✅ HTTP server closed');
        console.log('✅ Process terminated gracefully');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('');
      console.log('⚠️  SIGINT signal received: closing HTTP server');
      server.close(() => {
        console.log('✅ HTTP server closed');
        console.log('✅ Process terminated gracefully');
        process.exit(0);
      });
    });

  } catch (error) {
    console.error('');
    console.error('╔═══════════════════════════════════════════════════════════╗');
    console.error('║                                                           ║');
    console.error('║     ❌  FAILED TO START SERVER                            ║');
    console.error('║                                                           ║');
    console.error('╚═══════════════════════════════════════════════════════════╝');
    console.error('');
    console.error('Error Details:', error.message);
    console.error('');
    console.error('💡 Troubleshooting:');
    console.error('   1. Check if MongoDB is connected');
    console.error('   2. Verify .env file exists and has correct values');
    console.error('   3. Ensure all required dependencies are installed');
    console.error('   4. Check if port is available');
    console.error('');
    process.exit(1);
  }
};

// ============================================
// START THE SERVER
// ============================================

startServer();

// ============================================
// EXPORT APP AND SOCKET.IO (for testing purposes)  // ← MODIFIED
// ============================================

module.exports = { app, server, io };  // ← CHANGED: Export all three