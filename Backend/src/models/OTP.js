// models/OTP.js

import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    index: true
  },
  hashedOtp: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 600 // TTL: auto-delete after 600 seconds (10 minutes)
  }
}, {
  timestamps: false // disable auto timestamps to control createdAt ourselves
});

export default mongoose.model('OTP', otpSchema);
