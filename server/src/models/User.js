const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 60 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 6, select: false },
    businessName: { type: String, trim: true, maxlength: 100, default: '' },
    // Business settings: printed on invoices and used as defaults in forms.
    settings: {
      address: { type: String, trim: true, maxlength: 250, default: '' },
      phone: { type: String, trim: true, maxlength: 20, default: '' },
      gstin: { type: String, trim: true, uppercase: true, maxlength: 15, default: '' },
      invoicePrefix: { type: String, trim: true, uppercase: true, maxlength: 6, default: 'INV' },
      poPrefix: { type: String, trim: true, uppercase: true, maxlength: 6, default: 'PO' },
      defaultTaxRate: { type: Number, min: 0, max: 28, default: 0 },
      invoiceFooter: { type: String, trim: true, maxlength: 150, default: 'Thank you for your business!' },
    },
  },
  { timestamps: true }
);

// Hash the password only when it is new or changed.
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = function matchPassword(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
