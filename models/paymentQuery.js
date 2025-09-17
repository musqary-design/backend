const mongoose = require("mongoose");

const paymentQuerySchema = new mongoose.Schema({
  attachment: { type: String, required: true }, // URL or path to the proof of payment
  message: { type: String, required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("PaymentQuery", paymentQuerySchema);