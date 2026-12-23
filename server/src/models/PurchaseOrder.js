const mongoose = require('mongoose');

const poItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    sku: { type: String, required: true },
    unit: { type: String, default: 'pcs' },
    quantity: { type: Number, required: true, min: 1 },
    unitCost: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

// Purchase flow: Pending (ordered from supplier) -> Received (stock added) or Cancelled.
const purchaseOrderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    poNumber: { type: String, required: true },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
    supplierName: { type: String, required: true },
    items: { type: [poItemSchema], validate: [(v) => v.length > 0, 'At least one item is required'] },
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['Pending', 'Received', 'Cancelled'], default: 'Pending' },
    expectedDate: { type: Date, default: null },
    receivedAt: { type: Date, default: null },
    note: { type: String, trim: true, maxlength: 250, default: '' },
  },
  { timestamps: true }
);

purchaseOrderSchema.index({ user: 1, poNumber: 1 }, { unique: true });
purchaseOrderSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('PurchaseOrder', purchaseOrderSchema);
