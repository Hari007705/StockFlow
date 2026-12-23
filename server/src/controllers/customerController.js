const Customer = require('../models/Customer');
const Sale = require('../models/Sale');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildMeta, escapeRegex } = require('../utils/pagination');

const pickCustomerFields = ({ name, phone, email, address, gstin, notes }) => ({ name, phone, email, address, gstin, notes });

// Total spent / invoice count per customer (completed invoices only).
const getStatsFor = async (userId, customerIds) => {
  const stats = await Sale.aggregate([
    { $match: { user: userId, customer: { $in: customerIds }, status: 'Completed' } },
    {
      $group: {
        _id: '$customer',
        totalSpent: { $sum: '$grandTotal' },
        invoiceCount: { $sum: 1 },
        lastPurchase: { $max: '$createdAt' },
      },
    },
  ]);
  return new Map(stats.map((s) => [String(s._id), s]));
};

// GET /api/customers?search=&page=&limit=
const getCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.user._id };

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { phone: regex }, { email: regex }, { gstin: regex }];
  }

  const [customers, total] = await Promise.all([
    Customer.find(filter).sort({ name: 1 }).skip(skip).limit(limit).lean(),
    Customer.countDocuments(filter),
  ]);

  const stats = await getStatsFor(req.user._id, customers.map((c) => c._id));
  const data = customers.map((c) => {
    const s = stats.get(String(c._id));
    return { ...c, totalSpent: s?.totalSpent || 0, invoiceCount: s?.invoiceCount || 0, lastPurchase: s?.lastPurchase || null };
  });

  res.json({ success: true, data, meta: buildMeta(total, page, limit) });
});

// GET /api/customers/all  (for the New Sale dropdown)
const getAllCustomers = asyncHandler(async (req, res) => {
  const data = await Customer.find({ user: req.user._id }).select('name phone').sort({ name: 1 }).lean();
  res.json({ success: true, data });
});

// GET /api/customers/:id
const getCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!customer) throw new ApiError(404, 'Customer not found');

  const [stats, invoices] = await Promise.all([
    getStatsFor(req.user._id, [customer._id]),
    Sale.find({ user: req.user._id, customer: customer._id })
      .select('invoiceNumber grandTotal status paymentMethod createdAt items.quantity')
      .sort({ createdAt: -1 })
      .limit(20),
  ]);
  const s = stats.get(String(customer._id));

  res.json({
    success: true,
    data: {
      ...customer,
      totalSpent: s?.totalSpent || 0,
      invoiceCount: s?.invoiceCount || 0,
      lastPurchase: s?.lastPurchase || null,
      averageBill: s ? s.totalSpent / s.invoiceCount : 0,
    },
    invoices,
  });
});

// POST /api/customers
const createCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.create({ ...pickCustomerFields(req.body), user: req.user._id });
  res.status(201).json({ success: true, message: 'Customer added', data: customer });
});

// PUT /api/customers/:id
const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, pickCustomerFields(req.body), {
    new: true,
    runValidators: true,
  });
  if (!customer) throw new ApiError(404, 'Customer not found');
  res.json({ success: true, message: 'Customer updated', data: customer });
});

// DELETE /api/customers/:id
const deleteCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ _id: req.params.id, user: req.user._id });
  if (!customer) throw new ApiError(404, 'Customer not found');

  const invoices = await Sale.countDocuments({ user: req.user._id, customer: customer._id });
  if (invoices > 0) throw new ApiError(400, `Cannot delete: this customer has ${invoices} invoice(s)`);

  await customer.deleteOne();
  res.json({ success: true, message: 'Customer deleted' });
});

module.exports = { getCustomers, getAllCustomers, getCustomer, createCustomer, updateCustomer, deleteCustomer };
