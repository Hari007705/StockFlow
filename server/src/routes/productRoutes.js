const express = require('express');
const {
  getProducts,
  getCategories,
  getProductOptions,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadImage,
  deleteImage,
} = require('../controllers/productController');
const { handleImageUpload } = require('../middleware/uploadMiddleware');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { idRule, productRules, createProductRules } = require('../validators/productValidators');

const router = express.Router();

router.use(protect);

router.route('/').get(getProducts).post(createProductRules, validate, createProduct);
router.get('/categories', getCategories);
router.get('/options', getProductOptions);
router
  .route('/:id')
  .get(idRule, validate, getProduct)
  .put(idRule, productRules, validate, updateProduct)
  .delete(idRule, validate, deleteProduct);

router
  .route('/:id/image')
  .post(idRule, validate, handleImageUpload, uploadImage)
  .delete(idRule, validate, deleteImage);

module.exports = router;
