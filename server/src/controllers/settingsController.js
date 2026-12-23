const asyncHandler = require('../utils/asyncHandler');

const SETTING_FIELDS = ['address', 'phone', 'gstin', 'invoicePrefix', 'poPrefix', 'defaultTaxRate', 'invoiceFooter'];

// GET /api/settings
const getSettings = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { businessName: req.user.businessName, ...req.user.settings.toObject() } });
});

// PUT /api/settings
const updateSettings = asyncHandler(async (req, res) => {
  if (req.body.businessName !== undefined) req.user.businessName = req.body.businessName;
  SETTING_FIELDS.forEach((field) => {
    if (req.body[field] !== undefined) req.user.settings[field] = req.body[field];
  });
  await req.user.save();

  res.json({
    success: true,
    message: 'Settings saved',
    data: { businessName: req.user.businessName, ...req.user.settings.toObject() },
  });
});

module.exports = { getSettings, updateSettings };
