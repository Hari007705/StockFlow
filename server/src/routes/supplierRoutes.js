const express = require('express');
const {
  getSuppliers,
  getAllSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} = require('../controllers/supplierController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { supplierIdRule, supplierRules } = require('../validators/supplierValidators');

const router = express.Router();

router.use(protect);

router.route('/').get(getSuppliers).post(supplierRules, validate, createSupplier);
router.get('/all', getAllSuppliers);
router
  .route('/:id')
  .put(supplierIdRule, supplierRules, validate, updateSupplier)
  .delete(supplierIdRule, validate, deleteSupplier);

module.exports = router;
