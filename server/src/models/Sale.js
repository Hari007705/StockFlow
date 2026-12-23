const mongoose = require('mongoose');

const saleItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    // Name/SKU/price are copied so old invoices stay correct even if the product changes later.
    name: { type: String, required: true },
    sku: { type: String, required: true },
    category: { type: String, default: 'Uncategorized' },
    unit: { type: String, default: 'pcs' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    costPrice: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const saleSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    invoiceNumber: { type: String, required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null, index: true },
    customerName: { type: String, trim: true, maxlength: 80, default: 'Walk-in Customer' },
    customerPhone: { type: String, trim: true, maxlength: 20, default: '' },
    items: { type: [saleItemSchema], validate: [(v) => v.length > 0, 'At least one item is required'] },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    taxRate: { type: Number, default: 0, min: 0, max: 28 },
    taxAmount: { type: Number, default: 0, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    profit: { type: Number, default: 0 },
    paymentMethod: { type: String, enum: ['Cash', 'UPI', 'Card'], default: 'Cash' },
    status: { type: String, enum: ['Completed', 'Cancelled'], default: 'Completed' },
    note: { type: String, trim: true, maxlength: 250, default: '' },
  },
  { timestamps: true }
);

saleSchema.index({ user: 1, invoiceNumber: 1 }, { unique: true });
saleSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Sale', saleSchema);
