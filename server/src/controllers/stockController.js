const mongoose = require('mongoose');
const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildMeta } = require('../utils/pagination');

// "2026-01-31" is read as local time (not UTC) so date filters match the user's calendar day.
const parseDate = (value, label) => {
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) throw new ApiError(400, `Invalid ${label} date`);
  return date;
};

const recordTransaction = (req, product, type) =>
  StockTransaction.create({
    user: req.user._id,
    product: product._id,
    type,
    quantity: req.body.quantity,
    balanceAfter: product.quantity,
    unitPrice: req.body.unitPrice || (type === 'IN' ? product.costPrice : product.sellingPrice),
    reason: req.body.reason,
    note: req.body.note || '',
  });

// POST /api/stock/in
const stockIn = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;

  // $inc is atomic, so two requests at the same time cannot overwrite each other.
  const product = await Product.findOneAndUpdate(
    { _id: productId, user: req.user._id },
    { $inc: { quantity } },
    { new: true }
  );
  if (!product) throw new ApiError(404, 'Product not found');

  const transaction = await recordTransaction(req, product, 'IN');
  res.status(201).json({
    success: true,
    message: `${quantity} ${product.unit} added to ${product.name}`,
    data: { product, transaction },
  });
});

// POST /api/stock/out
const stockOut = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;

  // The quantity condition in the filter prevents stock from ever going negative.
  const product = await Product.findOneAndUpdate(
    { _id: productId, user: req.user._id, quantity: { $gte: quantity } },
    { $inc: { quantity: -quantity } },
    { new: true }
  );

  if (!product) {
    const existing = await Product.findOne({ _id: productId, user: req.user._id });
    if (!existing) throw new ApiError(404, 'Product not found');
    throw new ApiError(400, `Insufficient stock. Only ${existing.quantity} ${existing.unit} available`, {
      quantity: `Only ${existing.quantity} available`,
    });
  }

  const transaction = await recordTransaction(req, product, 'OUT');
  res.status(201).json({
    success: true,
    message: `${quantity} ${product.unit} removed from ${product.name}`,
    data: { product, transaction },
  });
});

// GET /api/stock/transactions?productId=&type=&from=&to=&page=&limit=
const getTransactions = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { productId, type, from, to } = req.query;
  const filter = { user: req.user._id };

  if (productId) {
    if (!mongoose.isValidObjectId(productId)) throw new ApiError(400, 'Invalid product id');
    filter.product = productId;
  }
  if (type === 'IN' || type === 'OUT') filter.type = type;

  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = parseDate(from, 'from');
    if (to) {
      const end = parseDate(to, 'to');
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const [data, total] = await Promise.all([
    StockTransaction.find(filter)
      .populate('product', 'name sku unit')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    StockTransaction.countDocuments(filter),
  ]);

  res.json({ success: true, data, meta: buildMeta(total, page, limit) });
});

module.exports = { stockIn, stockOut, getTransactions };
