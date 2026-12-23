const { body } = require('express-validator');

const settingsRules = [
  body('businessName').optional().trim().isLength({ max: 100 }),
  body('address').optional().trim().isLength({ max: 250 }),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[0-9+\-\s()]{7,20}$/)
    .withMessage('Enter a valid phone number'),
  body('gstin')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 15, max: 15 })
    .withMessage('GSTIN must be 15 characters'),
  body('invoicePrefix')
    .optional()
    .trim()
    .matches(/^[A-Za-z]{1,6}$/)
    .withMessage('Prefix must be 1-6 letters'),
  body('poPrefix')
    .optional()
    .trim()
    .matches(/^[A-Za-z]{1,6}$/)
    .withMessage('Prefix must be 1-6 letters'),
  body('defaultTaxRate').optional().isIn([0, 5, 12, 18, 28]).withMessage('Choose a valid GST rate').toFloat(),
  body('invoiceFooter').optional().trim().isLength({ max: 150 }),
];

module.exports = { settingsRules };
