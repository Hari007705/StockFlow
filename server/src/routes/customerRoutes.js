const express = require('express');
const {
  getCustomers,
  getAllCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} = require('../controllers/customerController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { customerIdRule, customerRules } = require('../validators/customerValidators');

const router = express.Router();

router.use(protect);

router.route('/').get(getCustomers).post(customerRules, validate, createCustomer);
router.get('/all', getAllCustomers);
router
  .route('/:id')
  .get(customerIdRule, validate, getCustomer)
  .put(customerIdRule, customerRules, validate, updateCustomer)
  .delete(customerIdRule, validate, deleteCustomer);

module.exports = router;
