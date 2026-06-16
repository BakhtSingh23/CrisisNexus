const mongoose = require('mongoose');
require('dotenv').config();

/**
 * MongoDB Atlas Connection Configuration
 * Establishes and manages database connection with comprehensive error handling
 */

// MongoDB Connection Options
const options = {
  maxPoolSize: 10,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  retryWrites: true,
  retryReads: true,
  w: 'majority',
  appName: 'EmergencyResponseSystem'
};

/**
 * Connect to MongoDB Atlas
 * @returns {Promise} Mongoose connection promise
 */
const connectDB = async () => {
  try {
    const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
    
    if (!MONGODB_URI) {
      throw new Error(
        'MongoDB connection string not found. ' +
        'Please set MONGODB_URI or MONGO_URI in your .env file'
      );
    }
    
    if (!MONGODB_URI.startsWith('mongodb://') && !MONGODB_URI.startsWith('mongodb+srv://')) {
      throw new Error(
        'Invalid MongoDB connection string format. ' +
        'Must start with mongodb:// or mongodb+srv://'
      );
    }
    
    console.log('🔄 Connecting to MongoDB Atlas...');
    
    const conn = await mongoose.connect(MONGODB_URI, options);
    
    console.log('✅ MongoDB Atlas Connected Successfully!');
    if (conn && conn.connection) {
      console.log(`📍 Host: ${conn.connection.host || 'Unknown'}`);
      console.log(`🗄️  Database: ${conn.connection.name || 'Unknown'}`);
      console.log(`🔌 Connection State: ${getConnectionState(conn.connection.readyState || 0)}`);
    }
    
    return conn;
    
  } catch (error) {
    console.error('❌ MongoDB Atlas Connection Error:');
    console.error(`   Error Message: ${error.message || 'Unknown error'}`);
    
    // Don't exit process - let caller decide what to do
    // Check for specific error types
    if (error && error.message) {
      if (error.message.includes('ENOTFOUND') || error.message.includes('getaddrinfo')) {
        console.error('   💡 Tip: Check your internet connection and MongoDB cluster URL');
      } else if (error.message.includes('authentication failed')) {
        console.error('   💡 Tip: Verify your database username and password');
      } else if (error.message.includes('bad auth')) {
        console.error('   💡 Tip: Check your authentication credentials in the connection string');
      } else if (error.message.includes('ECONNREFUSED')) {
        console.error('   💡 Tip: Ensure MongoDB is running and accessible');
      } else if (error.message.includes('IP whitelist') || error.message.includes('Could not connect')) {
        console.error('   💡 Tip: Add your IP address to MongoDB Atlas network access whitelist');
      }
    }
    
    // Throw so the caller can handle it (with fallback)
    throw error;
  }
};

/**
 * Get human-readable connection state
 * @param {number} state - Mongoose connection state code
 * @returns {string} Connection state description
 */
const getConnectionState = (state) => {
  const states = {
    0: 'Disconnected',
    1: 'Connected',
    2: 'Connecting',
    3: 'Disconnecting',
    99: 'Uninitialized'
  };
  return states[state] || 'Unknown';
};

/**
 * Gracefully close database connection
 * @returns {Promise} Close connection promise
 */
const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    console.log('🔌 MongoDB connection closed gracefully');
  } catch (error) {
    console.error('❌ Error closing MongoDB connection:', error.message);
    throw error;
  }
};

// Connection Event Listeners
mongoose.connection.on('connected', () => {
  console.log('📡 Mongoose connected to MongoDB Atlas');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ Mongoose connection error:', err.message);
});

mongoose.connection.on('disconnected', () => {
  console.log('🔌 Mongoose disconnected from MongoDB Atlas');
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄 Mongoose reconnected to MongoDB Atlas');
});

mongoose.connection.on('reconnectFailed', () => {
  console.error('❌ Mongoose reconnection failed');
});

// Handle application termination
process.on('SIGINT', async () => {
  console.log('\n⚠️  SIGINT signal received: closing MongoDB connection');
  await disconnectDB();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n⚠️  SIGTERM signal received: closing MongoDB connection');
  await disconnectDB();
  process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', async (error) => {
  console.error('❌ Uncaught Exception:', error.message);
  console.error(error.stack);
  await disconnectDB();
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', async (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise);
  console.error('Reason:', reason);
  await disconnectDB();
  process.exit(1);
});

module.exports = {
  connectDB,
  disconnectDB,
  getConnectionState
};