const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  label: { type: String, required: true, unique: true },
  value : { type: String },
  description: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Category', categorySchema);