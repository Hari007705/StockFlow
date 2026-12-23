const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, trim: true, maxlength: 20, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    address: { type: String, trim: true, maxlength: 250, default: '' },
    gstin: { type: String, trim: true, uppercase: true, maxlength: 15, default: '' },
    notes: { type: String, trim: true, maxlength: 250, default: '' },
  },
  { timestamps: true }
);

// A phone number can belong to only one customer of the same user (empty phones are allowed many times).
customerSchema.index(
  { user: 1, phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $gt: '' } } }
);

module.exports = mongoose.model('Customer', customerSchema);
