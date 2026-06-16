const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters']
    },
    
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true, // Allows multiple null values but unique non-null values
      validate: {
        validator: function(v) {
          // Email validation regex
          return !v || /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(v);
        },
        message: 'Please enter a valid email address'
      }
    },
    
    phone: {
      type: String,
      trim: true,
      unique: true,
      sparse: true, // Allows multiple null values but unique non-null values
      validate: {
        validator: function(v) {
          // Phone validation (supports various formats)
          return !v || /^[\d\s\-\+\(\)]{10,}$/.test(v);
        },
        message: 'Please enter a valid phone number'
      }
    },
    
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false // Don't include password in queries by default
    },
    
    role: {
      type: String,
      enum: {
        values: ['citizen', 'authority', 'paramedic', 'hospital'],
        message: '{VALUE} is not a valid role'
      },
      required: [true, 'User role is required'],
      default: 'citizen'
    },
    
    accountStatus: {
      type: String,
      enum: {
        values: ['active', 'inactive', 'suspended', 'pending'],
        message: '{VALUE} is not a valid account status'
      },
      default: 'active'
    },
    
    // Additional useful fields
    profilePicture: {
      type: String,
      default: null
    },
    
    lastLogin: {
      type: Date,
      default: null
    },
    
    passwordChangedAt: Date,
    passwordResetToken: String,
    passwordResetExpires: Date
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt fields
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Validate that at least email or phone is provided
userSchema.pre('validate', function(next) {
  if (!this.email && !this.phone) {
    this.invalidate('email', 'Either email or phone number is required');
    this.invalidate('phone', 'Either email or phone number is required');
  }
  next();
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) return next();
  
  try {
    // Generate salt and hash password
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Update passwordChangedAt when password is modified
userSchema.pre('save', function(next) {
  if (!this.isModified('password') || this.isNew) return next();
  
  // Subtract 1 second to ensure token is created after password change
  this.passwordChangedAt = Date.now() - 1000;
  next();
});

// Instance method to compare passwords
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Instance method to check if password was changed after JWT was issued
userSchema.methods.changedPasswordAfter = function(JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// Instance method to check if account is active
userSchema.methods.isActive = function() {
  return this.accountStatus === 'active';
};

// Static method to find user by email or phone
userSchema.statics.findByEmailOrPhone = function(identifier) {
  // Check if identifier looks like an email
  const isEmail = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(identifier);
  
  if (isEmail) {
    return this.findOne({ email: identifier });
  } else {
    return this.findOne({ phone: identifier });
  }
};

// Virtual for full user identifier
userSchema.virtual('identifier').get(function() {
  return this.email || this.phone;
});

const User = mongoose.model('User', userSchema);

module.exports = User;