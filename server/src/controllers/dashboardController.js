const Product = require('../models/Product');
const Supplier = require('../models/Supplier');
const StockTransaction = require('../models/StockTransaction');
const Sale = require('../models/Sale');
const asyncHandler = require('../utils/asyncHandler');

// Server timezone, so day-wise chart buckets match the local calendar day.
const TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

const toDayKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

// GET /api/dashboard/stats  - every number here is calculated from the database.
const getStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const days = Math.min(Math.max(parseInt(req.query.days, 10) || 7, 1), 90);

  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));

  const lowStockExpr = { $expr: { $and: [{ $gt: ['$quantity', 0] }, { $lte: ['$quantity', '$reorderLevel'] }] } };

  const [
    totals,
    totalSuppliers,
    lowStockCount,
    outOfStockCount,
    lowStockProducts,
    recentTransactions,
    movement,
    categoryValue,
    salesSummary,
    todaySales,
  ] = await Promise.all([
    Product.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalUnits: { $sum: '$quantity' },
          stockValue: { $sum: { $multiply: ['$quantity', '$costPrice'] } },
          retailValue: { $sum: { $multiply: ['$quantity', '$sellingPrice'] } },
        },
      },
    ]),
    Supplier.countDocuments({ user: userId }),
    Product.countDocuments({ user: userId, ...lowStockExpr }),
    Product.countDocuments({ user: userId, quantity: 0 }),
    Product.find({ user: userId, $expr: { $lte: ['$quantity', '$reorderLevel'] } })
      .select('name sku quantity reorderLevel unit')
      .sort({ quantity: 1 })
      .limit(6),
    StockTransaction.find({ user: userId })
      .populate('product', 'name sku unit')
      .sort({ createdAt: -1 })
      .limit(6),
    StockTransaction.aggregate([
      { $match: { user: userId, createdAt: { $gte: since } } },
      {
        $group: {
          _id: { day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } }, type: '$type' },
          quantity: { $sum: '$quantity' },
        },
      },
    ]),
    Product.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$category', value: { $sum: { $multiply: ['$quantity', '$costPrice'] } } } },
      { $sort: { value: -1 } },
      { $limit: 6 },
    ]),
    Sale.aggregate([
      { $match: { user: userId, status: 'Completed', createdAt: { $gte: since } } },
      { $group: { _id: null, revenue: { $sum: '$grandTotal' }, profit: { $sum: '$profit' }, count: { $sum: 1 } } },
    ]),
    Sale.aggregate([
      { $match: { user: userId, status: 'Completed', createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } } },
      { $group: { _id: null, revenue: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
    ]),
  ]);

  // Build one entry per day so the chart has no gaps.
  const movementMap = {};
  movement.forEach(({ _id, quantity }) => {
    movementMap[_id.day] = movementMap[_id.day] || { IN: 0, OUT: 0 };
    movementMap[_id.day][_id.type] = quantity;
  });
  const stockMovement = [];
  for (let i = 0; i < days; i += 1) {
    const date = new Date(since);
    date.setDate(since.getDate() + i);
    const key = toDayKey(date);
    stockMovement.push({ date: key, stockIn: movementMap[key]?.IN || 0, stockOut: movementMap[key]?.OUT || 0 });
  }

  const summary = totals[0] || { totalProducts: 0, totalUnits: 0, stockValue: 0, retailValue: 0 };

  res.json({
    success: true,
    data: {
      totalProducts: summary.totalProducts,
      totalUnits: summary.totalUnits,
      stockValue: summary.stockValue,
      potentialProfit: summary.retailValue - summary.stockValue,
      totalSuppliers,
      lowStockCount,
      outOfStockCount,
      lowStockProducts,
      recentTransactions,
      stockMovement,
      categoryValue: categoryValue.map((c) => ({ category: c._id, value: c.value })),
      sales: salesSummary[0] || { revenue: 0, profit: 0, count: 0 },
      todaySales: todaySales[0] || { revenue: 0, count: 0 },
    },
  });
});

module.exports = { getStats };
