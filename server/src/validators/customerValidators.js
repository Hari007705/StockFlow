const { body, param } = require('express-validator');

const customerIdRule = [param('id').isMongoId().withMessage('Invalid customer id')];

const customerRules = [
  body('name').trim().notEmpty().withMessage('Customer name is required').isLength({ max: 80 }),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[0-9+\-\s()]{7,20}$/)
    .withMessage('Enter a valid phone number'),
  body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Enter a valid email'),
  body('address').optional().trim().isLength({ max: 250 }),
  body('gstin')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 15, max: 15 })
    .withMessage('GSTIN must be 15 characters'),
  body('notes').optional().trim().isLength({ max: 250 }),
];

module.exports = { customerIdRule, customerRules };
