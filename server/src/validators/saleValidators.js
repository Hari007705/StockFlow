const { body, param } = require('express-validator');

const saleIdRule = [param('id').isMongoId().withMessage('Invalid invoice id')];

const createSaleRules = [
  body('customerId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid customer'),
  body('customerName').optional().trim().isLength({ max: 80 }),
  body('customerPhone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[0-9+\-\s()]{7,20}$/)
    .withMessage('Enter a valid phone number'),
  body('items').isArray({ min: 1, max: 50 }).withMessage('Add at least one product'),
  body('items.*.productId').isMongoId().withMessage('Invalid product in items'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Item quantity must be at least 1').toInt(),
  body('discount').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Discount cannot be negative').toFloat(),
  body('taxRate').optional({ values: 'falsy' }).isFloat({ min: 0, max: 28 }).withMessage('GST must be between 0 and 28%').toFloat(),
  body('paymentMethod').optional().isIn(['Cash', 'UPI', 'Card']).withMessage('Invalid payment method'),
  body('note').optional().trim().isLength({ max: 250 }),
];

module.exports = { saleIdRule, createSaleRules };
