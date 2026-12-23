const PurchaseOrder = require('../models/PurchaseOrder');
const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const Counter = require('../models/Counter');
const StockTransaction = require('../models/StockTransaction');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildMeta, escapeRegex } = require('../utils/pagination');

const round2 = (n) => Math.round(n * 100) / 100;

// POST /api/purchases  - creates a Pending order. Stock is NOT changed until it is received.
const createPurchase = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const supplier = await Supplier.findOne({ _id: req.body.supplierId, user: userId });
  if (!supplier) throw new ApiError(400, 'Supplier not found', { supplierId: 'Invalid supplier' });

  const ids = [...new Set(req.body.items.map((i) => i.productId))];
  if (ids.length !== req.body.items.length) throw new ApiError(400, 'Each product can be added only once');

  const products = await Product.find({ _id: { $in: ids }, user: userId });
  if (products.length !== ids.length) throw new ApiError(400, 'One or more products were not found');
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const items = req.body.items.map(({ productId, quantity, unitCost }) => {
    const p = productMap.get(productId);
    return { product: p._id, name: p.name, sku: p.sku, unit: p.unit, quantity, unitCost, total: round2(quantity * unitCost) };
  });

  const seq = await Counter.next(userId, 'purchase');
  const order = await PurchaseOrder.create({
    user: userId,
    poNumber: `${req.user.settings?.poPrefix || 'PO'}-${String(seq).padStart(4, '0')}`,
    supplier: supplier._id,
    supplierName: supplier.name,
    items,
    totalAmount: round2(items.reduce((sum, i) => sum + i.total, 0)),
    expectedDate: req.body.expectedDate || null,
    note: req.body.note || '',
  });

  res.status(201).json({ success: true, message: `Purchase order ${order.poNumber} created`, data: order });
});

// GET /api/purchases?search=&status=&supplier=&page=&limit=
const getPurchases = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { search, status, supplier } = req.query;
  const filter = { user: req.user._id };

  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ poNumber: regex }, { supplierName: regex }];
  }
  if (['Pending', 'Received', 'Cancelled'].includes(status)) filter.status = status;
  if (supplier) filter.supplier = supplier;

  const [data, total, summary] = await Promise.all([
    PurchaseOrder.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
    PurchaseOrder.countDocuments(filter),
    PurchaseOrder.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$totalAmount' } } },
    ]),
  ]);

  const byStatus = Object.fromEntries(summary.map((s) => [s._id, { count: s.count, amount: s.amount }]));
  res.json({ success: true, data, meta: buildMeta(total, page, limit), summary: byStatus });
});

// GET /api/purchases/:id
const getPurchase = asyncHandler(async (req, res) => {
  const order = await PurchaseOrder.findOne({ _id: req.params.id, user: req.user._id }).populate(
    'supplier',
    'name contactPerson phone email address'
  );
  if (!order) throw new ApiError(404, 'Purchase order not found');
  res.json({ success: true, data: order });
});

// PATCH /api/purchases/:id/receive  - goods arrived: add stock + ledger entries.
const receivePurchase = asyncHandler(async (req, res) => {
  // Changing the status first (atomically) makes sure the same order can never be received twice.
  const order = await PurchaseOrder.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: 'Pending' },
    { status: 'Received', receivedAt: new Date() },
    { new: true }
  );
  if (!order) {
    const existing = await PurchaseOrder.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) throw new ApiError(404, 'Purchase order not found');
    throw new ApiError(400, `This order is already ${existing.status.toLowerCase()}`);
  }

  const ledger = [];
  for (const item of order.items) {
    const product = await Product.findOneAndUpdate(
      { _id: item.product, user: req.user._id },
      { $inc: { quantity: item.quantity } },
      { new: true }
    );
    if (product) {
      ledger.push({
        user: req.user._id,
        product: product._id,
        type: 'IN',
        quantity: item.quantity,
        balanceAfter: product.quantity,
        unitPrice: item.unitCost,
        reason: 'Purchase',
        note: `${order.poNumber} from ${order.supplierName}`,
      });
    }
  }
  if (ledger.length) await StockTransaction.insertMany(ledger);

  res.json({ success: true, message: `${order.poNumber} received. Stock updated for ${ledger.length} product(s)`, data: order });
});

// PATCH /api/purchases/:id/cancel
const cancelPurchase = asyncHandler(async (req, res) => {
  const order = await PurchaseOrder.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: 'Pending' },
    { status: 'Cancelled' },
    { new: true }
  );
  if (!order) {
    const existing = await PurchaseOrder.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) throw new ApiError(404, 'Purchase order not found');
    throw new ApiError(400, `Only pending orders can be cancelled. This one is ${existing.status.toLowerCase()}`);
  }
  res.json({ success: true, message: `${order.poNumber} cancelled`, data: order });
});

module.exports = { createPurchase, getPurchases, getPurchase, receivePurchase, cancelPurchase };
