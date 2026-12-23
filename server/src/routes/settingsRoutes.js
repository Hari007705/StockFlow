const express = require('express');
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { settingsRules } = require('../validators/settingsValidators');

const router = express.Router();

router.use(protect);

router.route('/').get(getSettings).put(settingsRules, validate, updateSettings);

module.exports = router;
