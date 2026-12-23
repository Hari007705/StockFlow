const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Counter = require('../models/Counter');
const Customer = require('../models/Customer');
const StockTransaction = require('../models/StockTransaction');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildMeta, escapeRegex } = require('../utils/pagination');

const round2 = (n) => Math.round(n * 100) / 100;

// Adds the same product twice? Merge it into one line.
const mergeItems = (items) => {
  const map = new Map();
  items.forEach(({ productId, quantity }) => map.set(productId, (map.get(productId) || 0) + quantity));
  return [...map.entries()].map(([productId, quantity]) => ({ productId, quantity }));
};

// POST /api/sales
const createSale = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const items = mergeItems(req.body.items);

  // A saved customer must belong to this user; their name/phone are copied onto the invoice.
  let customer = null;
  if (req.body.customerId) {
    customer = await Customer.findOne({ _id: req.body.customerId, user: userId });
    if (!customer) throw new ApiError(400, 'Customer not found', { customerId: 'Invalid customer' });
  }

  const products = await Product.find({ _id: { $in: items.map((i) => i.productId) }, user: userId });
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  // 1) Validate everything before touching stock.
  const fieldErrors = {};
  items.forEach((item, index) => {
    const product = productMap.get(item.productId);
    if (!product) fieldErrors[`items.${index}`] = 'Product not found';
    else if (product.quantity < item.quantity) {
      fieldErrors[`items.${index}`] = `${product.name}: only ${product.quantity} ${product.unit} available`;
    }
  });
  if (Object.keys(fieldErrors).length) {
    throw new ApiError(400, Object.values(fieldErrors)[0], fieldErrors);
  }

  // 2) Deduct stock atomically. If any item fails (someone sold it meanwhile), undo the earlier ones.
  const deducted = [];
  try {
    for (const item of items) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.productId, user: userId, quantity: { $gte: item.quantity } },
        { $inc: { quantity: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        const name = productMap.get(item.productId).name;
        throw new ApiError(409, `${name} stock changed while billing. Please try again.`);
      }
      deducted.push({ item, product: updated });
    }
  } catch (err) {
    await Promise.all(
      deducted.map(({ item }) => Product.updateOne({ _id: item.productId, user: userId }, { $inc: { quantity: item.quantity } }))
    );
    throw err;
  }

  // 3) Prices always come from the database, never from the browser.
  const lines = deducted.map(({ item, product }) => ({
    product: product._id,
    name: product.name,
    sku: product.sku,
    category: product.category,
    unit: product.unit,
    quantity: item.quantity,
    unitPrice: product.sellingPrice,
    costPrice: product.costPrice,
    total: round2(product.sellingPrice * item.quantity),
  }));

  const subtotal = round2(lines.reduce((sum, l) => sum + l.total, 0));
  const discount = Math.min(round2(req.body.discount || 0), subtotal);
  const taxRate = req.body.taxRate || 0;
  const taxAmount = round2(((subtotal - discount) * taxRate) / 100);
  const grandTotal = round2(subtotal - discount + taxAmount);
  const cost = lines.reduce((sum, l) => sum + l.costPrice * l.quantity, 0);

  const seq = await Counter.next(userId, 'invoice');
  const invoiceNumber = `${req.user.settings?.invoicePrefix || 'INV'}-${String(seq).padStart(4, '0')}`;

  const sale = await Sale.create({
    user: userId,
    invoiceNumber,
    customer: customer?._id || null,
    customerName: customer?.name || req.body.customerName?.trim() || 'Walk-in Customer',
    customerPhone: customer?.phone || req.body.customerPhone || '',
    items: lines,
    subtotal,
    discount,
    taxRate,
    taxAmount,
    grandTotal,
    profit: round2(subtotal - discount - cost),
    paymentMethod: req.body.paymentMethod || 'Cash',
    note: req.body.note || '',
  });

  // 4) Every item also goes into the stock ledger.
  await StockTransaction.insertMany(
    deducted.map(({ item, product }) => ({
      user: userId,
      product: product._id,
      type: 'OUT',
      quantity: item.quantity,
      balanceAfter: product.quantity,
      unitPrice: product.sellingPrice,
      reason: 'Sale',
      note: `Invoice ${invoiceNumber}`,
    }))
  );

  res.status(201).json({ success: true, message: `Invoice ${invoiceNumber} created`, data: sale });
});

// GET /api/sales?search=&status=&from=&to=&page=&limit=
const getSales = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { search, status, from, to } = req.query;
  const filter = { user: req.user._id };

  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ invoiceNumber: regex }, { customerName: regex }, { customerPhone: regex }];
  }
  if (status === 'Completed' || status === 'Cancelled') filter.status = status;
  if (from || to) {
    filter.createdAt = {};
    const parse = (v) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T00:00:00` : v);
    if (from) {
      const start = parse(from);
      if (Number.isNaN(start.getTime())) throw new ApiError(400, 'Invalid from date');
      filter.createdAt.$gte = start;
    }
    if (to) {
      const end = parse(to);
      if (Number.isNaN(end.getTime())) throw new ApiError(400, 'Invalid to date');
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const [data, total, summary] = await Promise.all([
    Sale.find(filter).select('-items.costPrice').sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
    Sale.countDocuments(filter),
    Sale.aggregate([
      { $match: { ...filter, status: 'Completed' } },
      { $group: { _id: null, revenue: { $sum: '$grandTotal' }, profit: { $sum: '$profit' }, count: { $sum: 1 } } },
    ]),
  ]);

  res.json({
    success: true,
    data,
    meta: buildMeta(total, page, limit),
    summary: summary[0] ? { revenue: summary[0].revenue, profit: summary[0].profit, count: summary[0].count } : { revenue: 0, profit: 0, count: 0 },
  });
});

// GET /api/sales/:id
const getSale = asyncHandler(async (req, res) => {
  const sale = await Sale.findOne({ _id: req.params.id, user: req.user._id });
  if (!sale) throw new ApiError(404, 'Invoice not found');
  res.json({ success: true, data: sale });
});

// PATCH /api/sales/:id/cancel  - puts the stock back and marks the invoice cancelled.
const cancelSale = asyncHandler(async (req, res) => {
  const sale = await Sale.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: 'Completed' },
    { status: 'Cancelled' },
    { new: true }
  );
  if (!sale) {
    const exists = await Sale.exists({ _id: req.params.id, user: req.user._id });
    throw new ApiError(exists ? 400 : 404, exists ? 'Invoice is already cancelled' : 'Invoice not found');
  }

  const ledger = [];
  for (const item of sale.items) {
    const product = await Product.findOneAndUpdate(
      { _id: item.product, user: req.user._id },
      { $inc: { quantity: item.quantity } },
      { new: true }
    );
    // The product may have been deleted after the sale; then there is no stock to restore.
    if (product) {
      ledger.push({
        user: req.user._id,
        product: product._id,
        type: 'IN',
        quantity: item.quantity,
        balanceAfter: product.quantity,
        unitPrice: item.unitPrice,
        reason: 'Return',
        note: `Cancelled ${sale.invoiceNumber}`,
      });
    }
  }
  if (ledger.length) await StockTransaction.insertMany(ledger);

  res.json({ success: true, message: `${sale.invoiceNumber} cancelled and stock restored`, data: sale });
});

module.exports = { createSale, getSales, getSale, cancelSale };
