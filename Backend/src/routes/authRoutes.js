// src/routes/authRoutes.js
import express from 'express';
import { 
  registerStudent, 
  requestOTP, 
  verifyOTP, 
  login,
  logout,
  getMe  // Add this import
} from '../controllers/authController.js';
import { protect } from '../middlewares/auth.js'; // Make sure you import protect

const router = express.Router();

// Public routes
router.route('/register-student').post(registerStudent);
router.route('/request-otp').post(requestOTP);
router.route('/verify-otp').post(verifyOTP);
router.route('/login').post(login);

// Protected routes
router.route('/me').get(protect, getMe); // Only accessible when logged in
router.route('/logout').get(logout);

export default router;