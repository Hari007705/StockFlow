const { body } = require('express-validator');

const IN_REASONS = ['Purchase', 'Return', 'Adjustment'];
const OUT_REASONS = ['Sale', 'Damaged', 'Adjustment'];

const stockRules = (reasons) => [
  body('productId').isMongoId().withMessage('Select a valid product'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1').toInt(),
  body('reason').isIn(reasons).withMessage(`Reason must be one of: ${reasons.join(', ')}`),
  body('unitPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).toFloat(),
  body('note').optional().trim().isLength({ max: 250 }),
];

module.exports = {
  stockInRules: stockRules(IN_REASONS),
  stockOutRules: stockRules(OUT_REASONS),
};
