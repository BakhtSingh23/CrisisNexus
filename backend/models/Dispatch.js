const mongoose = require('mongoose');

const dispatchSchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: [true, 'Incident reference is required']
    },
    
    ambulance: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ambulance',
      required: [true, 'Ambulance reference is required']
    },
    
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      default: null // May be assigned later during dispatch
    },
    
    dispatchTime: {
      type: Date,
      required: [true, 'Dispatch time is required'],
      default: Date.now
    },
    
    acknowledgedTime: {
      type: Date,
      default: null
    },
    
    enrouteTime: {
      type: Date,
      default: null
    },
    
    arrivalTime: {
      type: Date,
      default: null // Arrival at incident scene
    },
    
    departureFromSceneTime: {
      type: Date,
      default: null // Departure from incident to hospital
    },
    
    arrivalAtHospitalTime: {
      type: Date,
      default: null
    },
    
    completionTime: {
      type: Date,
      default: null
    },
    
    dispatchStatus: {
      type: String,
      enum: {
        values: [
          'dispatched',
          'acknowledged',
          'enroute',
          'arrived_at_scene',
          'departed_to_hospital',
          'arrived_at_hospital',
          'completed',
          'cancelled'
        ],
        message: '{VALUE} is not a valid dispatch status'
      },
      required: [true, 'Dispatch status is required'],
      default: 'dispatched'
    },
    
    priority: {
      type: String,
      enum: {
        values: ['critical', 'high', 'medium', 'low'],
        message: '{VALUE} is not a valid priority level'
      },
      required: [true, 'Priority is required'],
      default: 'medium'
    },
    
    dispatchedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Dispatcher reference is required']
    },
    
    assignedParamedics: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    
    route: {
      toScene: {
        distance: {
          type: Number, // in kilometers
          default: null
        },
        estimatedDuration: {
          type: Number, // in minutes
          default: null
        },
        actualDuration: {
          type: Number, // in minutes
          default: null
        }
      },
      toHospital: {
        distance: {
          type: Number, // in kilometers
          default: null
        },
        estimatedDuration: {
          type: Number, // in minutes
          default: null
        },
        actualDuration: {
          type: Number, // in minutes
          default: null
        }
      }
    },
    
    responseMetrics: {
      dispatchToAcknowledgement: {
        type: Number, // in seconds
        default: null
      },
      dispatchToArrival: {
        type: Number, // in minutes
        default: null
      },
      sceneToHospital: {
        type: Number, // in minutes
        default: null
      },
      totalResponseTime: {
        type: Number, // in minutes
        default: null
      }
    },
    
    patientInfo: {
      count: {
        type: Number,
        min: 0,
        default: 1
      },
      condition: {
        type: String,
        enum: ['critical', 'serious', 'stable', 'minor'],
        default: 'stable'
      },
      transportRequired: {
        type: Boolean,
        default: true
      }
    },
    
    treatmentProvided: [{
      type: {
        type: String,
        required: true
      },
      providedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      timestamp: {
        type: Date,
        default: Date.now
      },
      notes: String
    }],
    
    communicationLog: [{
      timestamp: {
        type: Date,
        default: Date.now
      },
      from: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      to: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      message: {
        type: String,
        required: true,
        maxlength: 500
      },
      messageType: {
        type: String,
        enum: ['status_update', 'request', 'alert', 'general'],
        default: 'general'
      }
    }],
    
    statusHistory: [{
      status: {
        type: String,
        enum: [
          'dispatched',
          'acknowledged',
          'enroute',
          'arrived_at_scene',
          'departed_to_hospital',
          'arrived_at_hospital',
          'completed',
          'cancelled'
        ]
      },
      timestamp: {
        type: Date,
        default: Date.now
      },
      location: {
        type: {
          type: String,
          enum: ['Point']
        },
        coordinates: [Number] // [longitude, latitude]
      },
      updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    }],
    
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500
    },
    
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    
    cancelledAt: {
      type: Date,
      default: null
    },
    
    notes: {
      type: String,
      trim: true,
      maxlength: 1000
    },
    
    rating: {
      score: {
        type: Number,
        min: 1,
        max: 5,
        default: null
      },
      feedback: {
        type: String,
        maxlength: 500
      },
      ratedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      ratedAt: Date
    }
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Indexes for efficient queries
dispatchSchema.index({ incident: 1 });
dispatchSchema.index({ ambulance: 1 });
dispatchSchema.index({ hospital: 1 });
dispatchSchema.index({ dispatchStatus: 1 });
dispatchSchema.index({ dispatchedBy: 1 });
dispatchSchema.index({ dispatchTime: -1 });
dispatchSchema.index({ priority: 1, dispatchStatus: 1 });

// Compound index for active dispatches
dispatchSchema.index({ 
  dispatchStatus: 1, 
  priority: 1, 
  dispatchTime: -1 
});

// Virtual to check if dispatch is active
dispatchSchema.virtual('isActive').get(function() {
  return ![
    'completed',
    'cancelled'
  ].includes(this.dispatchStatus);
});

// Virtual to check if dispatch is completed
dispatchSchema.virtual('isCompleted').get(function() {
  return this.dispatchStatus === 'completed';
});

// Virtual to check if dispatch is cancelled
dispatchSchema.virtual('isCancelled').get(function() {
  return this.dispatchStatus === 'cancelled';
});

// Virtual for total elapsed time
dispatchSchema.virtual('elapsedTime').get(function() {
  const endTime = this.completionTime || this.cancelledAt || Date.now();
  return Math.round((endTime - this.dispatchTime) / (1000 * 60)); // in minutes
});

// Pre-save middleware to update status history
dispatchSchema.pre('save', function(next) {
  if (this.isModified('dispatchStatus')) {
    this.statusHistory.push({
      status: this.dispatchStatus,
      timestamp: Date.now()
    });
    
    // Update specific timestamps based on status
    const now = Date.now();
    
    switch (this.dispatchStatus) {
      case 'acknowledged':
        if (!this.acknowledgedTime) {
          this.acknowledgedTime = now;
        }
        break;
      case 'enroute':
        if (!this.enrouteTime) {
          this.enrouteTime = now;
        }
        break;
      case 'arrived_at_scene':
        if (!this.arrivalTime) {
          this.arrivalTime = now;
        }
        break;
      case 'departed_to_hospital':
        if (!this.departureFromSceneTime) {
          this.departureFromSceneTime = now;
        }
        break;
      case 'arrived_at_hospital':
        if (!this.arrivalAtHospitalTime) {
          this.arrivalAtHospitalTime = now;
        }
        break;
      case 'completed':
        if (!this.completionTime) {
          this.completionTime = now;
        }
        break;
      case 'cancelled':
        if (!this.cancelledAt) {
          this.cancelledAt = now;
        }
        break;
    }
  }
  next();
});

// Pre-save middleware to calculate response metrics
dispatchSchema.pre('save', function(next) {
  // Calculate dispatch to acknowledgement time
  if (this.acknowledgedTime && !this.responseMetrics.dispatchToAcknowledgement) {
    this.responseMetrics.dispatchToAcknowledgement = 
      Math.round((this.acknowledgedTime - this.dispatchTime) / 1000); // seconds
  }
  
  // Calculate dispatch to arrival time
  if (this.arrivalTime && !this.responseMetrics.dispatchToArrival) {
    this.responseMetrics.dispatchToArrival = 
      Math.round((this.arrivalTime - this.dispatchTime) / (1000 * 60)); // minutes
  }
  
  // Calculate scene to hospital time
  if (this.arrivalAtHospitalTime && this.departureFromSceneTime && 
      !this.responseMetrics.sceneToHospital) {
    this.responseMetrics.sceneToHospital = 
      Math.round((this.arrivalAtHospitalTime - this.departureFromSceneTime) / (1000 * 60)); // minutes
  }
  
  // Calculate total response time
  if (this.completionTime && !this.responseMetrics.totalResponseTime) {
    this.responseMetrics.totalResponseTime = 
      Math.round((this.completionTime - this.dispatchTime) / (1000 * 60)); // minutes
  }
  
  // Calculate actual durations
  if (this.arrivalTime && this.enrouteTime && !this.route.toScene.actualDuration) {
    this.route.toScene.actualDuration = 
      Math.round((this.arrivalTime - this.enrouteTime) / (1000 * 60)); // minutes
  }
  
  if (this.arrivalAtHospitalTime && this.departureFromSceneTime && 
      !this.route.toHospital.actualDuration) {
    this.route.toHospital.actualDuration = 
      Math.round((this.arrivalAtHospitalTime - this.departureFromSceneTime) / (1000 * 60)); // minutes
  }
  
  next();
});

// Static method to find active dispatches
dispatchSchema.statics.findActive = function() {
  return this.find({
    dispatchStatus: { 
      $nin: ['completed', 'cancelled'] 
    }
  }).sort({ priority: 1, dispatchTime: 1 });
};

// Static method to find dispatches by ambulance
dispatchSchema.statics.findByAmbulance = function(ambulanceId, includeCompleted = false) {
  const query = { ambulance: ambulanceId };
  
  if (!includeCompleted) {
    query.dispatchStatus = { $nin: ['completed', 'cancelled'] };
  }
  
  return this.find(query).sort({ dispatchTime: -1 });
};

// Static method to find dispatches by hospital
dispatchSchema.statics.findByHospital = function(hospitalId, startDate = null, endDate = null) {
  const query = { hospital: hospitalId };
  
  if (startDate || endDate) {
    query.dispatchTime = {};
    if (startDate) query.dispatchTime.$gte = startDate;
    if (endDate) query.dispatchTime.$lte = endDate;
  }
  
  return this.find(query).sort({ dispatchTime: -1 });
};

// Static method to get dispatch statistics
dispatchSchema.statics.getStatistics = async function(startDate, endDate) {
  const match = {
    dispatchStatus: 'completed'
  };
  
  if (startDate || endDate) {
    match.dispatchTime = {};
    if (startDate) match.dispatchTime.$gte = startDate;
    if (endDate) match.dispatchTime.$lte = endDate;
  }
  
  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalDispatches: { $sum: 1 },
        avgResponseTime: { $avg: '$responseMetrics.totalResponseTime' },
        avgDispatchToArrival: { $avg: '$responseMetrics.dispatchToArrival' },
        avgSceneToHospital: { $avg: '$responseMetrics.sceneToHospital' },
        totalPatients: { $sum: '$patientInfo.count' }
      }
    }
  ]);
};

// Instance method to update status
dispatchSchema.methods.updateStatus = function(newStatus, userId = null, location = null) {
  this.dispatchStatus = newStatus;
  
  const historyEntry = {
    status: newStatus,
    timestamp: Date.now()
  };
  
  if (userId) {
    historyEntry.updatedBy = userId;
  }
  
  if (location) {
    historyEntry.location = location;
  }
  
  this.statusHistory.push(historyEntry);
  
  return this.save();
};

// Instance method to assign hospital
dispatchSchema.methods.assignHospital = function(hospitalId) {
  this.hospital = hospitalId;
  return this.save();
};

// Instance method to add communication log
dispatchSchema.methods.addCommunication = function(from, to, message, messageType = 'general') {
  this.communicationLog.push({
    from,
    to,
    message,
    messageType,
    timestamp: Date.now()
  });
  return this.save();
};

// Instance method to add treatment
dispatchSchema.methods.addTreatment = function(treatmentType, providedBy, notes = null) {
  this.treatmentProvided.push({
    type: treatmentType,
    providedBy,
    notes,
    timestamp: Date.now()
  });
  return this.save();
};

// Instance method to cancel dispatch
dispatchSchema.methods.cancel = function(reason, userId) {
  this.dispatchStatus = 'cancelled';
  this.cancellationReason = reason;
  this.cancelledBy = userId;
  this.cancelledAt = Date.now();
  
  this.statusHistory.push({
    status: 'cancelled',
    timestamp: Date.now(),
    updatedBy: userId
  });
  
  return this.save();
};

// Instance method to complete dispatch
dispatchSchema.methods.complete = function(userId = null) {
  this.dispatchStatus = 'completed';
  this.completionTime = Date.now();
  
  const historyEntry = {
    status: 'completed',
    timestamp: this.completionTime
  };
  
  if (userId) {
    historyEntry.updatedBy = userId;
  }
  
  this.statusHistory.push(historyEntry);
  
  return this.save();
};

// Instance method to add rating
dispatchSchema.methods.addRating = function(score, feedback, userId) {
  this.rating = {
    score,
    feedback,
    ratedBy: userId,
    ratedAt: Date.now()
  };
  return this.save();
};

// Instance method to update route information
dispatchSchema.methods.updateRoute = function(routeType, distance, estimatedDuration) {
  if (routeType === 'toScene') {
    this.route.toScene.distance = distance;
    this.route.toScene.estimatedDuration = estimatedDuration;
  } else if (routeType === 'toHospital') {
    this.route.toHospital.distance = distance;
    this.route.toHospital.estimatedDuration = estimatedDuration;
  }
  return this.save();
};

const Dispatch = mongoose.model('Dispatch', dispatchSchema);

module.exports = Dispatch;