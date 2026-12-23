const express = require('express');
const { stockIn, stockOut, getTransactions } = require('../controllers/stockController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { stockInRules, stockOutRules } = require('../validators/stockValidators');

const router = express.Router();

router.use(protect);

router.post('/in', stockInRules, validate, stockIn);
router.post('/out', stockOutRules, validate, stockOut);
router.get('/transactions', getTransactions);

module.exports = router;
