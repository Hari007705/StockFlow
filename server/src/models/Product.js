const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    sku: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
    unit: { type: String, trim: true, default: 'pcs', maxlength: 20 },
    costPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    // Quantity is never edited directly: it only changes through stock transactions.
    quantity: { type: Number, default: 0, min: 0 },
    reorderLevel: { type: Number, default: 10, min: 0 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    image: { type: String, default: '' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// SKU must be unique for each user (two different users may reuse the same SKU).
productSchema.index({ user: 1, sku: 1 }, { unique: true });

productSchema.virtual('stockStatus').get(function stockStatus() {
  if (this.quantity === 0) return 'out';
  if (this.quantity <= this.reorderLevel) return 'low';
  return 'in';
});

productSchema.virtual('stockValue').get(function stockValue() {
  return this.quantity * this.costPrice;
});

module.exports = mongoose.model('Product', productSchema);
