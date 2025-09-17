const mongoose = require("mongoose");

const pendingOrderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // Reference to the user
  products: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true }, // Reference to the product
      quantity: { type: Number, required: true }, // Quantity of the product
    },
  ],
  totalAmount: { type: Number, required: true }, // Total amount for the order
  orderDate: { type: Date, default: Date.now }, // Date when the order was placed
  status: {
    type: String,
    enum: ["pending", "shipped", "delivered", "cancelled"],
    default: "pending", // Default status is pending
  },
  estimatedDeliveryDate: { type: Date }, // Estimated delivery date
});

module.exports = mongoose.model("PendingOrder", pendingOrderSchema);