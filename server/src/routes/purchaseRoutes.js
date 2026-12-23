const express = require('express');
const {
  createPurchase,
  getPurchases,
  getPurchase,
  receivePurchase,
  cancelPurchase,
} = require('../controllers/purchaseController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { purchaseIdRule, createPurchaseRules } = require('../validators/purchaseValidators');

const router = express.Router();

router.use(protect);

router.route('/').get(getPurchases).post(createPurchaseRules, validate, createPurchase);
router.get('/:id', purchaseIdRule, validate, getPurchase);
router.patch('/:id/receive', purchaseIdRule, validate, receivePurchase);
router.patch('/:id/cancel', purchaseIdRule, validate, cancelPurchase);

module.exports = router;
