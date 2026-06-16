const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema(
  {
    incidentType: {
      type: String,
      enum: {
        values: [
          'road_accident',
          'medical_emergency',
          'fire',
          'natural_disaster',
          'violence_crime',
          'drowning',
          'cardiac_arrest',
          'choking',
          'poisoning',
          'other'
        ],
        message: '{VALUE} is not a valid incident type'
      },
      required: [true, 'Incident type is required']
    },
    
    severityLevel: {
      type: String,
      enum: {
        values: ['critical', 'high', 'medium', 'low'],
        message: '{VALUE} is not a valid severity level'
      },
      required: [true, 'Severity level is required'],
      default: 'medium'
    },
    
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Location coordinates are required'],
        validate: {
          validator: function(coords) {
            // Validate longitude and latitude ranges
            return (
              coords.length === 2 &&
              coords[0] >= -180 && coords[0] <= 180 && // longitude
              coords[1] >= -90 && coords[1] <= 90      // latitude
            );
          },
          message: 'Invalid coordinates. Longitude must be between -180 and 180, latitude between -90 and 90'
        }
      },
      address: {
        type: String,
        trim: true
      }
    },
    
    status: {
      type: String,
      enum: {
        values: ['reported', 'verified', 'dispatched', 'in_progress', 'completed', 'cancelled'],
        message: '{VALUE} is not a valid incident status'
      },
      required: [true, 'Incident status is required'],
      default: 'reported'
    },
    
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporting user is required']
    },
    
    assignedAmbulance: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ambulance',
      default: null
    },
    
    assignedParamedics: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    
    victimCount: {
      type: Number,
      min: [1, 'At least one victim is required'],
      default: 1
    },
    
    contactNumber: {
      type: String,
      trim: true,
      match: [/^\+?[\d\s\-\(\)]+$/, 'Please provide a valid phone number'],
      default: null
    },
    
    additionalInfo: {
      type: String,
      trim: true,
      maxlength: [500, 'Additional information cannot exceed 500 characters'],
      default: null
    },
    
    images: [{
      type: String // URLs or paths to incident images
    }],
    
    priority: {
      type: Number,
      min: 1,
      max: 10,
      default: 5
    },
    
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    
    verifiedAt: {
      type: Date,
      default: null
    },
    
    dispatchedAt: {
      type: Date,
      default: null
    },
    
    completedAt: {
      type: Date,
      default: null
    },
    
    responseTime: {
      type: Number, // in minutes
      default: null
    },
    
    notes: [{
      addedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      content: {
        type: String,
        required: true,
        maxlength: 500
      },
      timestamp: {
        type: Date,
        default: Date.now
      }
    }],
    
    statusHistory: [{
      status: {
        type: String,
        enum: ['reported', 'verified', 'dispatched', 'in_progress', 'completed', 'cancelled']
      },
      changedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      timestamp: {
        type: Date,
        default: Date.now
      }
    }]
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Create 2dsphere index for geospatial queries
incidentSchema.index({ location: '2dsphere' });

// Index for efficient status queries
incidentSchema.index({ status: 1 });

// Compound index for status and severity queries
incidentSchema.index({ status: 1, severityLevel: 1 });

// Index for reporting user
incidentSchema.index({ reportedBy: 1 });

// Index for assigned ambulance
incidentSchema.index({ assignedAmbulance: 1 });

// Index for timestamp queries
incidentSchema.index({ createdAt: -1 });

// Virtual for latitude (easier access)
incidentSchema.virtual('latitude').get(function() {
  return this.location.coordinates[1];
});

// Virtual for longitude (easier access)
incidentSchema.virtual('longitude').get(function() {
  return this.location.coordinates[0];
});

// Virtual to check if incident is active
incidentSchema.virtual('isActive').get(function() {
  return ['reported', 'verified', 'dispatched', 'in_progress'].includes(this.status);
});

// Pre-save middleware to add status to history
incidentSchema.pre('save', function(next) {
  if (this.isModified('status')) {
    this.statusHistory.push({
      status: this.status,
      timestamp: Date.now()
    });
    
    // Update status-specific timestamps
    if (this.status === 'verified' && !this.verifiedAt) {
      this.verifiedAt = Date.now();
    }
    if (this.status === 'dispatched' && !this.dispatchedAt) {
      this.dispatchedAt = Date.now();
    }
    if (this.status === 'completed' && !this.completedAt) {
      this.completedAt = Date.now();
      
      // Calculate response time in minutes
      if (this.dispatchedAt) {
        this.responseTime = Math.round((this.completedAt - this.dispatchedAt) / (1000 * 60));
      }
    }
  }
  next();
});

// Static method to find nearby incidents
incidentSchema.statics.findNearby = function(longitude, latitude, maxDistance = 5000) {
  return this.find({
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: maxDistance // in meters
      }
    }
  });
};

// Static method to find active incidents by severity
incidentSchema.statics.findActiveBySeverity = function(severity) {
  return this.find({
    status: { $in: ['reported', 'verified', 'dispatched', 'in_progress'] },
    severityLevel: severity
  }).sort({ createdAt: -1 });
};

// Static method to find incidents awaiting assignment
incidentSchema.statics.findAwaitingAssignment = function() {
  return this.find({
    status: { $in: ['reported', 'verified'] },
    assignedAmbulance: null
  }).sort({ severityLevel: 1, createdAt: 1 });
};

// Instance method to add a note
incidentSchema.methods.addNote = function(userId, content) {
  this.notes.push({
    addedBy: userId,
    content: content,
    timestamp: Date.now()
  });
  return this.save();
};

// Instance method to assign ambulance
incidentSchema.methods.assignAmbulance = function(ambulanceId, userId) {
  this.assignedAmbulance = ambulanceId;
  if (this.status === 'reported' || this.status === 'verified') {
    this.status = 'dispatched';
  }
  if (userId) {
    this.statusHistory.push({
      status: 'dispatched',
      changedBy: userId,
      timestamp: Date.now()
    });
  }
  return this.save();
};

// Instance method to update status with history
incidentSchema.methods.updateStatus = function(newStatus, userId) {
  this.status = newStatus;
  this.statusHistory.push({
    status: newStatus,
    changedBy: userId,
    timestamp: Date.now()
  });
  return this.save();
};

// Instance method to calculate distance from a point
incidentSchema.methods.distanceFrom = function(longitude, latitude) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = this.toRadians(latitude - this.latitude);
  const dLon = this.toRadians(longitude - this.longitude);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(this.toRadians(this.latitude)) * 
    Math.cos(this.toRadians(latitude)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return distance; // in kilometers
};

// Helper method for distance calculation
incidentSchema.methods.toRadians = function(degrees) {
  return degrees * (Math.PI / 180);
};

const Incident = mongoose.model('Incident', incidentSchema);

module.exports = Incident;