const Sale = require('../models/Sale');
const PurchaseOrder = require('../models/PurchaseOrder');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

const TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

const parseDay = (value, fallback) => {
  if (!value) return fallback;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) throw new ApiError(400, 'Invalid date');
  return date;
};

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// GET /api/reports/sales?from=YYYY-MM-DD&to=YYYY-MM-DD
const getSalesReport = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const defaultFrom = new Date();
  defaultFrom.setDate(defaultFrom.getDate() - 29);
  defaultFrom.setHours(0, 0, 0, 0);

  const from = parseDay(req.query.from, defaultFrom);
  const to = parseDay(req.query.to, new Date());
  to.setHours(23, 59, 59, 999);
  if (from > to) throw new ApiError(400, '"From" date must be before "To" date');

  const rangeDays = Math.ceil((to - from) / 86400000);
  if (rangeDays > 366) throw new ApiError(400, 'Please choose a range of one year or less');
  // Long ranges are grouped by month so the chart stays readable.
  const byMonth = rangeDays > 92;

  const match = { user: userId, status: 'Completed', createdAt: { $gte: from, $lte: to } };

  const [summary, trend, topProducts, categories, payments, topCustomers, purchases] = await Promise.all([
    Sale.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          revenue: { $sum: '$grandTotal' },
          profit: { $sum: '$profit' },
          discount: { $sum: '$discount' },
          tax: { $sum: '$taxAmount' },
          invoices: { $sum: 1 },
          itemsSold: { $sum: { $sum: '$items.quantity' } },
        },
      },
    ]),
    Sale.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: byMonth ? '%Y-%m' : '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } },
          revenue: { $sum: '$grandTotal' },
          profit: { $sum: '$profit' },
          invoices: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Sale.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          sku: { $first: '$items.sku' },
          unit: { $first: '$items.unit' },
          quantity: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.total' },
          profit: { $sum: { $subtract: ['$items.total', { $multiply: ['$items.costPrice', '$items.quantity'] }] } },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 10 },
    ]),
    Sale.aggregate([
      { $match: match },
      { $unwind: '$items' },
      { $group: { _id: '$items.category', revenue: { $sum: '$items.total' }, quantity: { $sum: '$items.quantity' } } },
      { $sort: { revenue: -1 } },
    ]),
    Sale.aggregate([
      { $match: match },
      { $group: { _id: '$paymentMethod', revenue: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
      { $sort: { revenue: -1 } },
    ]),
    Sale.aggregate([
      { $match: { ...match, customerName: { $ne: 'Walk-in Customer' } } },
      { $group: { _id: '$customerName', revenue: { $sum: '$grandTotal' }, invoices: { $sum: 1 } } },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
    ]),
    PurchaseOrder.aggregate([
      { $match: { user: userId, status: 'Received', receivedAt: { $gte: from, $lte: to } } },
      { $group: { _id: null, amount: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
    ]),
  ]);

  // Fill missing days with zero so the chart has no gaps.
  const trendMap = new Map(trend.map((t) => [t._id, t]));
  const series = [];
  const cursor = new Date(from);
  if (byMonth) cursor.setDate(1);
  while (cursor <= to) {
    const key = byMonth ? dayKey(cursor).slice(0, 7) : dayKey(cursor);
    const t = trendMap.get(key);
    series.push({ period: key, revenue: t?.revenue || 0, profit: t?.profit || 0, invoices: t?.invoices || 0 });
    if (byMonth) cursor.setMonth(cursor.getMonth() + 1);
    else cursor.setDate(cursor.getDate() + 1);
  }

  const s = summary[0] || { revenue: 0, profit: 0, discount: 0, tax: 0, invoices: 0, itemsSold: 0 };

  res.json({
    success: true,
    data: {
      range: { from, to, groupBy: byMonth ? 'month' : 'day' },
      summary: {
        revenue: s.revenue,
        profit: s.profit,
        discount: s.discount,
        tax: s.tax,
        invoices: s.invoices,
        itemsSold: s.itemsSold,
        averageBill: s.invoices ? s.revenue / s.invoices : 0,
        margin: s.revenue ? (s.profit / s.revenue) * 100 : 0,
        purchases: purchases[0]?.amount || 0,
        purchaseOrders: purchases[0]?.count || 0,
      },
      trend: series,
      topProducts: topProducts.map(({ _id, ...rest }) => ({ productId: _id, ...rest })),
      categories: categories.map((c) => ({ category: c._id || 'Uncategorized', revenue: c.revenue, quantity: c.quantity })),
      payments: payments.map((p) => ({ method: p._id, revenue: p.revenue, count: p.count })),
      topCustomers: topCustomers.map((c) => ({ name: c._id, revenue: c.revenue, invoices: c.invoices })),
    },
  });
});

module.exports = { getSalesReport };
