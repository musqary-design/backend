const mongoose = require("mongoose");

const returnRefund = new mongoose.Schema({
  orderId: { type: String, required: true }, // Order ID or Transaction ID
  name: { type: String, required: true }, // Name of the customer
  message: { type: String, required: true }, // Message or reason for return/refund
  type: { type: String, required: true }, // Type of request (e.g., return, exchange)
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" }, // Reference to the Order model
  status: { type: String, default: "Pending" }, // Status of the request (e.g., Pending, Approved, Rejected)
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // Reference to the User model who created the request
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("ReturnRefund", returnRefund);
