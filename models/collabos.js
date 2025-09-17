const mongoose = require("mongoose");

const collaboSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: false },
  imageUrl: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  isVideo: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" }, // <-- Add this line
});

module.exports = mongoose.model("Collabo", collaboSchema);
