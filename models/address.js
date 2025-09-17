const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  country: { type: String, required: true },
  zip_code: { type: String, required: true },
  phone_number: { type: String, required: true },
  alternate_phone_number: { type: String },
  street: { type: String, required: true },
  locality: { type: String, required: true },
  landmark: { type: String },
  city: { type: String, required: true },
  state: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Address', addressSchema);