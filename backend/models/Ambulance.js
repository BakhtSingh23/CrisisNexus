const mongoose = require('mongoose');

const ambulanceSchema = new mongoose.Schema(
  {
    vehicleIdentifier: {
      type: String,
      required: [true, 'Vehicle identifier is required'],
      unique: true,
      trim: true,
      uppercase: true,
      validate: {
        validator: function(v) {
          // Validate format (e.g., AMB-001, EMG-123)
          return /^[A-Z]{2,4}-\d{3,5}$/.test(v);
        },
        message: 'Vehicle identifier must follow format: ABC-123 (2-4 letters, dash, 3-5 digits)'
      }
    },
    
    currentLocation: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Current location coordinates are required'],
        validate: {
          validator: function(coords) {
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
      },
      lastUpdated: {
        type: Date,
        default: Date.now
      }
    },
    
    availabilityStatus: {
      type: String,
      enum: {
        values: ['available', 'busy', 'offline', 'maintenance'],
        message: '{VALUE} is not a valid availability status'
      },
      required: [true, 'Availability status is required'],
      default: 'available'
    },
    
    assignedIncident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      default: null
    },
    
    assignedParamedic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      validate: {
        validator: async function(v) {
          if (!v) return true; // null is allowed
          const User = mongoose.model('User');
          const user = await User.findById(v);
          return user && user.role === 'paramedic';
        },
        message: 'Assigned user must have paramedic role'
      }
    },
    
    crewMembers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    
    vehicleType: {
      type: String,
      enum: {
        values: ['basic', 'advanced', 'air', 'specialized'],
        message: '{VALUE} is not a valid vehicle type'
      },
      default: 'basic'
    },
    
    equipment: [{
      name: {
        type: String,
        required: true
      },
      status: {
        type: String,
        enum: ['operational', 'damaged', 'missing'],
        default: 'operational'
      },
      lastChecked: {
        type: Date,
        default: Date.now
      }
    }],
    
    baseStation: {
      name: {
        type: String,
        trim: true
      },
      location: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point'
        },
        coordinates: {
          type: [Number] // [longitude, latitude]
        }
      }
    },
    
    capacity: {
      patients: {
        type: Number,
        min: 1,
        max: 10,
        default: 2
      },
      crew: {
        type: Number,
        min: 1,
        max: 6,
        default: 2
      }
    },
    
    mileage: {
      type: Number,
      min: 0,
      default: 0
    },
    
    fuelLevel: {
      type: Number,
      min: 0,
      max: 100,
      default: 100 // percentage
    },
    
    lastMaintenanceDate: {
      type: Date,
      default: null
    },
    
    nextMaintenanceDue: {
      type: Date,
      default: null
    },
    
    registrationNumber: {
      type: String,
      trim: true,
      uppercase: true
    },
    
    activeShift: {
      shiftId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Shift'
      },
      startTime: Date,
      endTime: Date
    },
    
    tripHistory: [{
      incident: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Incident'
      },
      startLocation: {
        type: {
          type: String,
          enum: ['Point']
        },
        coordinates: [Number]
      },
      endLocation: {
        type: {
          type: String,
          enum: ['Point']
        },
        coordinates: [Number]
      },
      startTime: Date,
      endTime: Date,
      distance: Number, // in kilometers
      duration: Number  // in minutes
    }],
    
    statusHistory: [{
      status: {
        type: String,
        enum: ['available', 'busy', 'offline', 'maintenance']
      },
      changedAt: {
        type: Date,
        default: Date.now
      },
      changedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    }]
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Create 2dsphere index for geospatial queries on current location
ambulanceSchema.index({ currentLocation: '2dsphere' });

// Index for availability status queries
ambulanceSchema.index({ availabilityStatus: 1 });

// Compound index for available ambulances
ambulanceSchema.index({ availabilityStatus: 1, vehicleType: 1 });

// Index for assigned paramedic
ambulanceSchema.index({ assignedParamedic: 1 });

// Index for assigned incident
ambulanceSchema.index({ assignedIncident: 1 });

// Virtual for current latitude
ambulanceSchema.virtual('latitude').get(function() {
  return this.currentLocation && this.currentLocation.coordinates ? this.currentLocation.coordinates[1] : null;
});

// Virtual for current longitude
ambulanceSchema.virtual('longitude').get(function() {
  return this.currentLocation && this.currentLocation.coordinates ? this.currentLocation.coordinates[0] : null;
});

// Virtual to check if ambulance is available
ambulanceSchema.virtual('isAvailable').get(function() {
  return this.availabilityStatus === 'available' && !this.assignedIncident;
});

// Virtual to check if ambulance needs maintenance
ambulanceSchema.virtual('needsMaintenance').get(function() {
  if (!this.nextMaintenanceDue) return false;
  return new Date() >= this.nextMaintenanceDue;
});

// Pre-save middleware to update status history
ambulanceSchema.pre('save', function(next) {
  if (this.isModified('availabilityStatus')) {
    this.statusHistory.push({
      status: this.availabilityStatus,
      changedAt: Date.now()
    });
  }
  next();
});

// Pre-save middleware to auto-update availability when incident is assigned
ambulanceSchema.pre('save', function(next) {
  if (this.isModified('assignedIncident')) {
    if (this.assignedIncident && this.availabilityStatus === 'available') {
      this.availabilityStatus = 'busy';
    } else if (!this.assignedIncident && this.availabilityStatus === 'busy') {
      this.availabilityStatus = 'available';
    }
  }
  next();
});

// Static method to find nearest available ambulances
ambulanceSchema.statics.findNearestAvailable = function(longitude, latitude, limit = 5, vehicleType = null) {
  const query = {
    availabilityStatus: 'available',
    assignedIncident: null,
    currentLocation: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        }
      }
    }
  };
  
  if (vehicleType) {
    query.vehicleType = vehicleType;
  }
  
  return this.find(query).limit(limit);
};

// Static method to find all available ambulances
ambulanceSchema.statics.findAvailable = function(vehicleType = null) {
  const query = {
    availabilityStatus: 'available',
    assignedIncident: null
  };
  
  if (vehicleType) {
    query.vehicleType = vehicleType;
  }
  
  return this.find(query);
};

// Static method to find ambulances by paramedic
ambulanceSchema.statics.findByParamedic = function(paramedicId) {
  return this.findOne({ assignedParamedic: paramedicId });
};

// Instance method to update location
ambulanceSchema.methods.updateLocation = function(longitude, latitude, address = null) {
  this.currentLocation.coordinates = [longitude, latitude];
  this.currentLocation.lastUpdated = Date.now();
  if (address) {
    this.currentLocation.address = address;
  }
  return this.save();
};

// Instance method to assign to incident
ambulanceSchema.methods.assignToIncident = function(incidentId, userId = null) {
  this.assignedIncident = incidentId;
  this.availabilityStatus = 'busy';
  
  if (userId) {
    this.statusHistory.push({
      status: 'busy',
      changedBy: userId,
      changedAt: Date.now()
    });
  }
  
  return this.save();
};

// Instance method to complete assignment
ambulanceSchema.methods.completeAssignment = function(userId = null) {
  // Add to trip history before clearing assignment
  if (this.assignedIncident) {
    const trip = {
      incident: this.assignedIncident,
      endLocation: {
        type: 'Point',
        coordinates: this.currentLocation.coordinates
      },
      endTime: Date.now()
    };
    
    this.tripHistory.push(trip);
  }
  
  this.assignedIncident = null;
  this.availabilityStatus = 'available';
  
  if (userId) {
    this.statusHistory.push({
      status: 'available',
      changedBy: userId,
      changedAt: Date.now()
    });
  }
  
  return this.save();
};

// Instance method to calculate distance from a point
ambulanceSchema.methods.distanceFrom = function(longitude, latitude) {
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
ambulanceSchema.methods.toRadians = function(degrees) {
  return degrees * (Math.PI / 180);
};

// Instance method to update equipment status
ambulanceSchema.methods.updateEquipment = function(equipmentName, status) {
  const equipment = this.equipment.find(e => e.name === equipmentName);
  if (equipment) {
    equipment.status = status;
    equipment.lastChecked = Date.now();
  }
  return this.save();
};

// Instance method to check if ambulance is operational
ambulanceSchema.methods.isOperational = function() {
  // Check if all critical equipment is operational
  const criticalEquipment = this.equipment.filter(e => 
    ['defibrillator', 'oxygen', 'stretcher'].includes(e.name.toLowerCase())
  );
  
  const allOperational = criticalEquipment.every(e => e.status === 'operational');
  const hasEnoughFuel = this.fuelLevel > 10;
  const notInMaintenance = this.availabilityStatus !== 'maintenance';
  
  return allOperational && hasEnoughFuel && notInMaintenance;
};

const Ambulance = mongoose.model('Ambulance', ambulanceSchema);

module.exports = Ambulance;