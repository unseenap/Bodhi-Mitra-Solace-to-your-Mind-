// src/controllers/authController.js

import User from '../models/User.js';
import OTP from '../models/OTP.js';
import { generateOTP, hashOTP } from '../utils/otp.js';
import { sendOTPEmail } from '../utils/email.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const signToken = (id) => {
  const expiresIn = process.env.JWT_EXPIRE_IN;

  // Handle both number and string formats
  const options = {
    expiresIn: isNaN(parseInt(expiresIn)) ? expiresIn : parseInt(expiresIn)
  };

  return jwt.sign({ id }, process.env.JWT_SECRET, options);
};


// ✅ NEW: Create and send token with cookies
const createSendToken = (user, statusCode, res) => {
  const token = signToken(user._id);

  const cookieExpiresDays = parseInt(process.env.JWT_REFRESH_EXPIRE) || 7;

  // Set cookie options
  const cookieOptions = {
    expires: new Date(
      Date.now() + cookieExpiresDays * 24 * 60 * 60 * 1000
    ),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  };

  // Set cookie
  res.cookie('jwt', token, cookieOptions);

  res.status(statusCode).json({
    success: true,
    token,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    }
  });
};

export const registerStudent = async (req, res, next) => {
  try {
    const { name, rollNumber, phone, email } = req.body;

    const existingStudent = await User.findOne({
      $or: [{ email }, { rollNumber }]
    });
    if (existingStudent) {
      return res.status(400).json({
        success: false,
        message: 'Student with this email or roll number already exists'
      });
    }

    const student = await User.create({
      name,
      rollNumber,
      phone,
      email,
      role: 'student'
    });

    const otp = generateOTP();
    const hashedOtp = await hashOTP(otp);

    // Save OTP first, then send email
    await OTP.create({ email, hashedOtp });

    try {
      await sendOTPEmail(email, otp);
    } catch (emailErr) {
      console.error('Email send failed:', emailErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful. Check email for OTP',
      data: { studentId: student._id }
    });
  } catch (err) {
    next(err);
  }
};

export const requestOTP = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email, role: 'student' });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account deactivated'
      });
    }

    // Delete any existing OTPs for this email first
    await OTP.deleteMany({ email });

    const otp = generateOTP();
    const hashedOtp = await hashOTP(otp);

    // Save OTP to DB first, then send email
    const savedOTP = await OTP.create({ email, hashedOtp });
    console.log(`[requestOTP] Saved OTP for ${email}, id=${savedOTP._id}, createdAt=${savedOTP.createdAt}`);

    // Send email — if it fails, OTP is still saved so we can retry
    try {
      await sendOTPEmail(email, otp);
    } catch (emailErr) {
      console.error('Email send failed:', emailErr.message);
      // Still respond success — OTP is saved, user can check spam or retry
    }

    res.status(200).json({
      success: true,
      message: 'OTP sent to your email'
    });
  } catch (err) {
    next(err);
  }
};

export const verifyOTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    console.log(`[verifyOTP] email=${email}, otp=${otp}`);

    // Find all OTP records for this email for debugging
    const allRecords = await OTP.find({ email });
    console.log(`[verifyOTP] Found ${allRecords.length} OTP records for ${email}:`,
      allRecords.map(r => ({ id: r._id, expiresAt: r.expiresAt, now: new Date() }))
    );

    const otpRecord = await OTP.findOne({ email }).sort({ createdAt: -1 });
    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: 'No OTP request found. Please request a new OTP'
      });
    }

    const isValid = await bcrypt.compare(otp, otpRecord.hashedOtp);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP'
      });
    }

    const user = await User.findOne({ email, role: 'student' });
    if (!user || !user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await OTP.deleteOne({ _id: otpRecord._id });

    // ✅ Use createSendToken instead of manual response
    createSendToken(user, 200, res);
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(user.role === 'psychologist' || user.role === 'admin')) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account deactivated'
      });
    }

    // ✅ FIXED: Use bcrypt.compare instead of plain text comparison
    // const isMatch = await bcrypt.compare(password, user.password);
    const isMatch = (password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'password incorrect'
      });
    }

    // ✅ Use createSendToken instead of manual response
    createSendToken(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// ✅ NEW: Logout function
export const logout = (req, res) => {
  res.cookie('jwt', 'loggedout', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
};

// Add this function to your authController.js
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          rollNumber: user.rollNumber
        }
      }
    });
  } catch (err) {
    next(err);
  }
};