const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');
const rateLimiter = require('../middleware/rateLimiter');

// Public - called immediately after Firebase sign-in to check if profile exists
router.post('/check-profile', rateLimiter, authController.checkProfile);

// Public - register profile (user already authed with Firebase, just saving profile data)
router.post('/register', rateLimiter, authController.register);

// Protected - get current user
router.get('/me', auth, authController.getMe);

module.exports = router;
