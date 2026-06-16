const mongoose = require('mongoose');

const hospitalSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Hospital name is required'],
      trim: true,
      minlength: [3, 'Hospital name must be at least 3 characters long'],
      maxlength: [200, 'Hospital name cannot exceed 200 characters']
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
        required: [true, 'Hospital location coordinates are required'],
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
        street: {
          type: String,
          trim: true
        },
        city: {
          type: String,
          trim: true,
          required: [true, 'City is required']
        },
        state: {
          type: String,
          trim: true
        },
        country: {
          type: String,
          trim: true,
          required: [true, 'Country is required']
        },
        postalCode: {
          type: String,
          trim: true
        }
      }
    },
    
    availableBeds: {
      type: Number,
      required: [true, 'Available beds count is required'],
      min: [0, 'Available beds cannot be negative'],
      default: 0
    },
    
    totalBeds: {
      type: Number,
      required: [true, 'Total beds count is required'],
      min: [1, 'Total beds must be at least 1'],
      validate: {
        validator: function(v) {
          return v >= this.availableBeds;
        },
        message: 'Total beds must be greater than or equal to available beds'
      }
    },
    
    icuBeds: {
      available: {
        type: Number,
        required: [true, 'Available ICU beds count is required'],
        min: [0, 'Available ICU beds cannot be negative'],
        default: 0
      },
      total: {
        type: Number,
        required: [true, 'Total ICU beds count is required'],
        min: [0, 'Total ICU beds cannot be negative'],
        default: 0,
        validate: {
          validator: function(v) {
            return v >= this.icuBeds.available;
          },
          message: 'Total ICU beds must be greater than or equal to available ICU beds'
        }
      }
    },
    
    readinessStatus: {
      type: String,
      enum: {
        values: ['ready', 'limited', 'overloaded', 'closed'],
        message: '{VALUE} is not a valid readiness status'
      },
      required: [true, 'Readiness status is required'],
      default: 'ready'
    },
    
    emergencyContact: {
      phone: {
        type: String,
        required: [true, 'Emergency phone number is required'],
        trim: true,
        validate: {
          validator: function(v) {
            return /^[\d\s\-\+\(\)]{10,}$/.test(v);
          },
          message: 'Please enter a valid phone number'
        }
      },
      email: {
        type: String,
        trim: true,
        lowercase: true,
        validate: {
          validator: function(v) {
            return !v || /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(v);
          },
          message: 'Please enter a valid email address'
        }
      },
      alternatePhone: {
        type: String,
        trim: true,
        validate: {
          validator: function(v) {
            return !v || /^[\d\s\-\+\(\)]{10,}$/.test(v);
          },
          message: 'Please enter a valid phone number'
        }
      }
    },
    
    departments: [{
      name: {
        type: String,
        required: true,
        trim: true
      },
      available: {
        type: Boolean,
        default: true
      },
      contactExtension: {
        type: String,
        trim: true
      }
    }],
    
    specializations: [{
      type: String,
      enum: [
        'cardiology',
        'neurology',
        'orthopedics',
        'pediatrics',
        'oncology',
        'trauma',
        'burn_unit',
        'maternity',
        'emergency',
        'general'
      ]
    }],
    
    facilities: {
      emergencyRoom: {
        type: Boolean,
        default: true
      },
      operatingTheater: {
        type: Number,
        min: 0,
        default: 0
      },
      ambulanceService: {
        type: Boolean,
        default: false
      },
      bloodBank: {
        type: Boolean,
        default: false
      },
      pharmacy: {
        type: Boolean,
        default: false
      },
      laboratory: {
        type: Boolean,
        default: false
      },
      imaging: {
        xray: Boolean,
        ct: Boolean,
        mri: Boolean,
        ultrasound: Boolean
      }
    },
    
    operatingHours: {
      isOpen24x7: {
        type: Boolean,
        default: true
      },
      schedule: [{
        day: {
          type: String,
          enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
        },
        openTime: String,
        closeTime: String
      }]
    },
    
    administrator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    
    staff: [{
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      role: {
        type: String,
        enum: ['doctor', 'nurse', 'technician', 'admin', 'other']
      },
      department: String
    }],
    
    accreditation: {
      certified: {
        type: Boolean,
        default: false
      },
      certifications: [{
        name: String,
        issuedBy: String,
        validUntil: Date
      }]
    },
    
    rating: {
      average: {
        type: Number,
        min: 0,
        max: 5,
        default: 0
      },
      totalReviews: {
        type: Number,
        min: 0,
        default: 0
      }
    },
    
    waitingTime: {
      emergency: {
        type: Number, // in minutes
        default: 0
      },
      general: {
        type: Number, // in minutes
        default: 0
      },
      lastUpdated: {
        type: Date,
        default: Date.now
      }
    },
    
    bedOccupancyHistory: [{
      date: {
        type: Date,
        default: Date.now
      },
      availableBeds: Number,
      icuBedsAvailable: Number,
      occupancyRate: Number // percentage
    }],
    
    statusHistory: [{
      status: {
        type: String,
        enum: ['ready', 'limited', 'overloaded', 'closed']
      },
      changedAt: {
        type: Date,
        default: Date.now
      },
      changedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      reason: String
    }],
    
    incidentsHandled: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident'
    }],
    
    website: {
      type: String,
      trim: true
    },
    
    registrationNumber: {
      type: String,
      trim: true,
      unique: true,
      sparse: true
    },
    
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Create 2dsphere index for geospatial queries
hospitalSchema.index({ location: '2dsphere' });

// Index for readiness status queries
hospitalSchema.index({ readinessStatus: 1 });

// Compound index for available hospitals with beds
hospitalSchema.index({ readinessStatus: 1, availableBeds: -1 });

// Index for active hospitals
hospitalSchema.index({ isActive: 1 });

// Index for specializations
hospitalSchema.index({ specializations: 1 });

// Text index for searching by name or address
hospitalSchema.index({ 
  name: 'text', 
  'location.address.city': 'text',
  'location.address.street': 'text'
});

// Virtual for latitude
hospitalSchema.virtual('latitude').get(function() {
  return this.location.coordinates[1];
});

// Virtual for longitude
hospitalSchema.virtual('longitude').get(function() {
  return this.location.coordinates[0];
});

// Virtual for bed occupancy rate
hospitalSchema.virtual('occupancyRate').get(function() {
  if (this.totalBeds === 0) return 0;
  return Math.round(((this.totalBeds - this.availableBeds) / this.totalBeds) * 100);
});

// Virtual for ICU occupancy rate
hospitalSchema.virtual('icuOccupancyRate').get(function() {
  if (this.icuBeds.total === 0) return 0;
  return Math.round(((this.icuBeds.total - this.icuBeds.available) / this.icuBeds.total) * 100);
});

// Virtual to check if hospital can accept patients
hospitalSchema.virtual('canAcceptPatients').get(function() {
  return (
    this.isActive &&
    this.readinessStatus !== 'closed' &&
    (this.availableBeds > 0 || this.icuBeds.available > 0)
  );
});

// Virtual for full address
hospitalSchema.virtual('fullAddress').get(function() {
  const addr = this.location.address;
  return `${addr.street || ''}, ${addr.city}, ${addr.state || ''} ${addr.postalCode || ''}, ${addr.country}`.trim();
});

// Pre-save middleware to update readiness status based on bed availability
hospitalSchema.pre('save', function(next) {
  const occupancy = this.occupancyRate;
  
  if (!this.isActive) {
    this.readinessStatus = 'closed';
  } else if (occupancy >= 95) {
    this.readinessStatus = 'overloaded';
  } else if (occupancy >= 80) {
    this.readinessStatus = 'limited';
  } else {
    this.readinessStatus = 'ready';
  }
  
  next();
});

// Pre-save middleware to update status history
hospitalSchema.pre('save', function(next) {
  if (this.isModified('readinessStatus')) {
    this.statusHistory.push({
      status: this.readinessStatus,
      changedAt: Date.now()
    });
  }
  next();
});

// Pre-save middleware to log bed occupancy history (once per day)
hospitalSchema.pre('save', function(next) {
  if (this.isModified('availableBeds') || this.isModified('icuBeds.available')) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const lastEntry = this.bedOccupancyHistory[this.bedOccupancyHistory.length - 1];
    const lastEntryDate = lastEntry ? new Date(lastEntry.date) : null;
    
    if (!lastEntryDate || lastEntryDate < today) {
      this.bedOccupancyHistory.push({
        date: Date.now(),
        availableBeds: this.availableBeds,
        icuBedsAvailable: this.icuBeds.available,
        occupancyRate: this.occupancyRate
      });
    }
  }
  next();
});

// Static method to find nearest hospitals
hospitalSchema.statics.findNearest = function(longitude, latitude, limit = 5, options = {}) {
  const query = {
    isActive: true,
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        }
      }
    }
  };
  
  // Filter by readiness status
  if (options.readinessStatus) {
    query.readinessStatus = options.readinessStatus;
  } else {
    query.readinessStatus = { $ne: 'closed' };
  }
  
  // Filter by available beds
  if (options.requireBeds) {
    query.availableBeds = { $gt: 0 };
  }
  
  // Filter by ICU beds
  if (options.requireICU) {
    query['icuBeds.available'] = { $gt: 0 };
  }
  
  // Filter by specialization
  if (options.specialization) {
    query.specializations = options.specialization;
  }
  
  return this.find(query).limit(limit);
};

// Static method to find hospitals with available beds
hospitalSchema.statics.findWithAvailableBeds = function(minBeds = 1) {
  return this.find({
    isActive: true,
    readinessStatus: { $in: ['ready', 'limited'] },
    availableBeds: { $gte: minBeds }
  }).sort({ availableBeds: -1 });
};

// Static method to find hospitals with ICU availability
hospitalSchema.statics.findWithICU = function(minICUBeds = 1) {
  return this.find({
    isActive: true,
    readinessStatus: { $in: ['ready', 'limited'] },
    'icuBeds.available': { $gte: minICUBeds }
  }).sort({ 'icuBeds.available': -1 });
};

// Instance method to update bed count
hospitalSchema.methods.updateBeds = function(availableBeds, icuBedsAvailable) {
  if (availableBeds !== undefined && availableBeds >= 0 && availableBeds <= this.totalBeds) {
    this.availableBeds = availableBeds;
  }
  
  if (icuBedsAvailable !== undefined && icuBedsAvailable >= 0 && icuBedsAvailable <= this.icuBeds.total) {
    this.icuBeds.available = icuBedsAvailable;
  }
  
  return this.save();
};

// Instance method to admit patient (reduce available beds)
hospitalSchema.methods.admitPatient = function(requireICU = false) {
  if (requireICU) {
    if (this.icuBeds.available > 0) {
      this.icuBeds.available -= 1;
      this.availableBeds -= 1;
      return this.save();
    }
    throw new Error('No ICU beds available');
  } else {
    if (this.availableBeds > 0) {
      this.availableBeds -= 1;
      return this.save();
    }
    throw new Error('No beds available');
  }
};

// Instance method to discharge patient (increase available beds)
hospitalSchema.methods.dischargePatient = function(wasInICU = false) {
  if (wasInICU && this.icuBeds.available < this.icuBeds.total) {
    this.icuBeds.available += 1;
  }
  
  if (this.availableBeds < this.totalBeds) {
    this.availableBeds += 1;
  }
  
  return this.save();
};

// Instance method to calculate distance from a point
hospitalSchema.methods.distanceFrom = function(longitude, latitude) {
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
hospitalSchema.methods.toRadians = function(degrees) {
  return degrees * (Math.PI / 180);
};

// Instance method to update waiting time
hospitalSchema.methods.updateWaitingTime = function(emergency, general) {
  if (emergency !== undefined) {
    this.waitingTime.emergency = emergency;
  }
  if (general !== undefined) {
    this.waitingTime.general = general;
  }
  this.waitingTime.lastUpdated = Date.now();
  
  return this.save();
};

// Instance method to check if hospital is open now
hospitalSchema.methods.isOpenNow = function() {
  if (this.operatingHours.isOpen24x7) return true;
  
  const now = new Date();
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const today = dayNames[now.getDay()];
  
  const schedule = this.operatingHours.schedule.find(s => s.day === today);
  if (!schedule) return false;
  
  // Simple time comparison (would need more sophisticated logic for production)
  const currentTime = now.getHours() * 60 + now.getMinutes();
  const [openHour, openMin] = schedule.openTime.split(':').map(Number);
  const [closeHour, closeMin] = schedule.closeTime.split(':').map(Number);
  const openTime = openHour * 60 + openMin;
  const closeTime = closeHour * 60 + closeMin;
  
  return currentTime >= openTime && currentTime <= closeTime;
};

const Hospital = mongoose.model('Hospital', hospitalSchema);

module.exports = Hospital;