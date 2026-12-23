const { body, param } = require('express-validator');

const purchaseIdRule = [param('id').isMongoId().withMessage('Invalid purchase order id')];

const createPurchaseRules = [
  body('supplierId').isMongoId().withMessage('Select a supplier'),
  body('items').isArray({ min: 1, max: 50 }).withMessage('Add at least one product'),
  body('items.*.productId').isMongoId().withMessage('Invalid product in items'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Item quantity must be at least 1').toInt(),
  body('items.*.unitCost').isFloat({ min: 0 }).withMessage('Unit cost must be 0 or more').toFloat(),
  body('expectedDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid expected date'),
  body('note').optional().trim().isLength({ max: 250 }),
];

module.exports = { purchaseIdRule, createPurchaseRules };
