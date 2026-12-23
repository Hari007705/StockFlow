const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema(
  {
    // Owner of the record: every query filters by this field so users only see their own data.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    contactPerson: { type: String, trim: true, maxlength: 60, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    address: { type: String, trim: true, maxlength: 250, default: '' },
  },
  { timestamps: true }
);

supplierSchema.index({ user: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Supplier', supplierSchema);
