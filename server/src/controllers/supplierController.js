const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildMeta, escapeRegex } = require('../utils/pagination');

const pickSupplierFields = ({ name, contactPerson, email, phone, address }) => ({
  name,
  contactPerson,
  email,
  phone,
  address,
});

// GET /api/suppliers?search=&page=&limit=
const getSuppliers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.user._id };

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { contactPerson: regex }, { email: regex }, { phone: regex }];
  }

  const [suppliers, total] = await Promise.all([
    Supplier.find(filter).sort({ name: 1 }).skip(skip).limit(limit).lean(),
    Supplier.countDocuments(filter),
  ]);

  // Attach how many products each supplier provides.
  const counts = await Product.aggregate([
    { $match: { user: req.user._id, supplier: { $in: suppliers.map((s) => s._id) } } },
    { $group: { _id: '$supplier', count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  const data = suppliers.map((s) => ({ ...s, productCount: countMap[String(s._id)] || 0 }));

  res.json({ success: true, data, meta: buildMeta(total, page, limit) });
});

// GET /api/suppliers/all  (lightweight list for dropdowns)
const getAllSuppliers = asyncHandler(async (req, res) => {
  const data = await Supplier.find({ user: req.user._id }).select('name').sort({ name: 1 }).lean();
  res.json({ success: true, data });
});

// POST /api/suppliers
const createSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.create({ ...pickSupplierFields(req.body), user: req.user._id });
  res.status(201).json({ success: true, message: 'Supplier added', data: supplier });
});

// PUT /api/suppliers/:id
const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    pickSupplierFields(req.body),
    { new: true, runValidators: true }
  );
  if (!supplier) throw new ApiError(404, 'Supplier not found');
  res.json({ success: true, message: 'Supplier updated', data: supplier });
});

// DELETE /api/suppliers/:id
const deleteSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findOne({ _id: req.params.id, user: req.user._id });
  if (!supplier) throw new ApiError(404, 'Supplier not found');

  const linked = await Product.countDocuments({ user: req.user._id, supplier: supplier._id });
  if (linked > 0) {
    throw new ApiError(400, `Cannot delete: ${linked} product(s) are linked to this supplier`);
  }

  await supplier.deleteOne();
  res.json({ success: true, message: 'Supplier deleted' });
});

module.exports = { getSuppliers, getAllSuppliers, createSupplier, updateSupplier, deleteSupplier };
