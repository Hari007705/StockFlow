const express = require('express');
const { createSale, getSales, getSale, cancelSale } = require('../controllers/saleController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { saleIdRule, createSaleRules } = require('../validators/saleValidators');

const router = express.Router();

router.use(protect);

router.route('/').get(getSales).post(createSaleRules, validate, createSale);
router.get('/:id', saleIdRule, validate, getSale);
router.patch('/:id/cancel', saleIdRule, validate, cancelSale);

module.exports = router;
