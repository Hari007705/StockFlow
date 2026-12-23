const express = require('express');
const rateLimit = require('express-rate-limit');
const { register, login, getMe, updateProfile, changePassword } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { registerRules, loginRules, profileRules, passwordRules } = require('../validators/authValidators');

const router = express.Router();

// Slows down brute-force attempts on login/register.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  // Automated tests register many users quickly, so the limit is off only in the test environment.
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many attempts, please try again after 15 minutes' },
});

router.post('/register', authLimiter, registerRules, validate, register);
router.post('/login', authLimiter, loginRules, validate, login);
router.get('/me', protect, getMe);
router.put('/profile', protect, profileRules, validate, updateProfile);
router.put('/password', protect, passwordRules, validate, changePassword);

module.exports = router;
