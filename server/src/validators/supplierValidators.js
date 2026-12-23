const { body, param } = require('express-validator');

const supplierIdRule = [param('id').isMongoId().withMessage('Invalid supplier id')];

const supplierRules = [
  body('name').trim().notEmpty().withMessage('Supplier name is required').isLength({ max: 100 }),
  body('contactPerson').optional().trim().isLength({ max: 60 }),
  body('email').optional({ values: 'falsy' }).trim().isEmail().withMessage('Enter a valid email'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[0-9+\-\s()]{7,20}$/)
    .withMessage('Enter a valid phone number'),
  body('address').optional().trim().isLength({ max: 250 }),
];

module.exports = { supplierIdRule, supplierRules };
