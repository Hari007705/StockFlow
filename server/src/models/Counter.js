const mongoose = require('mongoose');

// Running number per user (used for invoice numbers INV-0001, INV-0002 ...).
const counterSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

counterSchema.index({ user: 1, name: 1 }, { unique: true });

counterSchema.statics.next = async function next(userId, name) {
  const counter = await this.findOneAndUpdate(
    { user: userId, name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
};

module.exports = mongoose.model('Counter', counterSchema);
