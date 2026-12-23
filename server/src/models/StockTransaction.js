const mongoose = require('mongoose');

// Stock ledger: one document for every stock movement (audit trail of quantity changes).
const stockTransactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    type: { type: String, enum: ['IN', 'OUT'], required: true },
    quantity: { type: Number, required: true, min: 1 },
    balanceAfter: { type: Number, required: true, min: 0 },
    unitPrice: { type: Number, default: 0, min: 0 },
    reason: {
      type: String,
      enum: ['Opening Stock', 'Purchase', 'Sale', 'Return', 'Damaged', 'Adjustment'],
      required: true,
    },
    note: { type: String, trim: true, maxlength: 250, default: '' },
  },
  { timestamps: true }
);

stockTransactionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('StockTransaction', stockTransactionSchema);
