const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const StockTransaction = require('../models/StockTransaction');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildMeta, escapeRegex } = require('../utils/pagination');
const { removeImageFile } = require('../middleware/uploadMiddleware');

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
  qty_asc: { quantity: 1 },
  qty_desc: { quantity: -1 },
  price_asc: { sellingPrice: 1 },
  price_desc: { sellingPrice: -1 },
};

const pickProductFields = (body) => ({
  name: body.name,
  sku: body.sku,
  category: body.category,
  supplier: body.supplier || null,
  unit: body.unit,
  costPrice: body.costPrice,
  sellingPrice: body.sellingPrice,
  reorderLevel: body.reorderLevel,
  description: body.description,
});

// Makes sure the chosen supplier belongs to the logged-in user.
const assertSupplierOwned = async (supplierId, userId) => {
  if (!supplierId) return;
  const supplier = await Supplier.exists({ _id: supplierId, user: userId });
  if (!supplier) throw new ApiError(400, 'Selected supplier was not found', { supplier: 'Invalid supplier' });
};

// GET /api/products?search=&category=&status=&sort=&page=&limit=
const getProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { search, category, status, supplier } = req.query;
  const filter = { user: req.user._id };

  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { sku: regex }, { category: regex }];
  }
  if (category) filter.category = category;
  if (supplier) filter.supplier = supplier;
  if (status === 'out') filter.quantity = 0;
  if (status === 'low') filter.$expr = { $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$reorderLevel'] }] };
  if (status === 'in') filter.$expr = { $gt: ['$quantity', '$reorderLevel'] };

  const sort = SORT_OPTIONS[req.query.sort] || SORT_OPTIONS.newest;

  const [products, total] = await Promise.all([
    Product.find(filter).populate('supplier', 'name').sort(sort).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({ success: true, data: products, meta: buildMeta(total, page, limit) });
});

// GET /api/products/categories
const getCategories = asyncHandler(async (req, res) => {
  const categories = await Product.distinct('category', { user: req.user._id });
  res.json({ success: true, data: categories.sort() });
});

// GET /api/products/options  (lightweight list for stock forms)
const getProductOptions = asyncHandler(async (req, res) => {
  const data = await Product.find({ user: req.user._id })
    .select('name sku category supplier quantity unit costPrice sellingPrice reorderLevel')
    .sort({ name: 1 });
  res.json({ success: true, data });
});

// GET /api/products/:id
const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, user: req.user._id }).populate(
    'supplier',
    'name contactPerson phone email'
  );
  if (!product) throw new ApiError(404, 'Product not found');

  const transactions = await StockTransaction.find({ product: product._id, user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(20);

  res.json({ success: true, data: product, transactions });
});

// POST /api/products
const createProduct = asyncHandler(async (req, res) => {
  const fields = pickProductFields(req.body);
  await assertSupplierOwned(fields.supplier, req.user._id);

  const openingStock = req.body.quantity || 0;
  const product = await Product.create({ ...fields, quantity: openingStock, user: req.user._id });

  // Opening stock is also recorded in the ledger so the history always matches the quantity.
  if (openingStock > 0) {
    await StockTransaction.create({
      user: req.user._id,
      product: product._id,
      type: 'IN',
      quantity: openingStock,
      balanceAfter: openingStock,
      unitPrice: product.costPrice,
      reason: 'Opening Stock',
      note: 'Initial stock when product was created',
    });
  }

  res.status(201).json({ success: true, message: 'Product created', data: product });
});

// PUT /api/products/:id  (quantity is intentionally not editable here)
const updateProduct = asyncHandler(async (req, res) => {
  const fields = pickProductFields(req.body);
  await assertSupplierOwned(fields.supplier, req.user._id);

  const product = await Product.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, fields, {
    new: true,
    runValidators: true,
  });
  if (!product) throw new ApiError(404, 'Product not found');

  res.json({ success: true, message: 'Product updated', data: product });
});

// DELETE /api/products/:id
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!product) throw new ApiError(404, 'Product not found');

  await StockTransaction.deleteMany({ product: product._id, user: req.user._id });
  removeImageFile(product.image);
  res.json({ success: true, message: 'Product deleted' });
});

// POST /api/products/:id/image  (multipart/form-data, field name "image")
const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please choose an image');

  const product = await Product.findOne({ _id: req.params.id, user: req.user._id });
  if (!product) {
    removeImageFile(req.file.filename);
    throw new ApiError(404, 'Product not found');
  }

  const oldImage = product.image;
  product.image = `/uploads/products/${req.file.filename}`;
  await product.save();
  removeImageFile(oldImage);

  res.json({ success: true, message: 'Image uploaded', data: product });
});

// DELETE /api/products/:id/image
const deleteImage = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, user: req.user._id });
  if (!product) throw new ApiError(404, 'Product not found');

  removeImageFile(product.image);
  product.image = '';
  await product.save();
  res.json({ success: true, message: 'Image removed', data: product });
});

module.exports = {
  getProducts,
  getCategories,
  getProductOptions,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadImage,
  deleteImage,
};
