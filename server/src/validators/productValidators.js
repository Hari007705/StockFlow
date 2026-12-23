const { body, param } = require('express-validator');

const idRule = [param('id').isMongoId().withMessage('Invalid product id')];

const productRules = [
  body('name').trim().notEmpty().withMessage('Product name is required').isLength({ max: 120 }),
  body('sku').trim().notEmpty().withMessage('SKU is required').isLength({ max: 40 }),
  body('category').trim().notEmpty().withMessage('Category is required').isLength({ max: 60 }),
  body('supplier')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('Invalid supplier'),
  body('unit').optional().trim().isLength({ max: 20 }),
  body('costPrice').isFloat({ min: 0 }).withMessage('Cost price must be 0 or more').toFloat(),
  body('sellingPrice').isFloat({ min: 0 }).withMessage('Selling price must be 0 or more').toFloat(),
  body('reorderLevel').optional().isInt({ min: 0 }).withMessage('Reorder level must be 0 or more').toInt(),
  body('description').optional().trim().isLength({ max: 500 }),
];

const createProductRules = [
  ...productRules,
  body('quantity').optional().isInt({ min: 0 }).withMessage('Opening stock must be 0 or more').toInt(),
];

module.exports = { idRule, productRules, createProductRules };
