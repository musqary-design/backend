const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  role: { type: String, default: "customer" },
  password: { type: String },
  reviews: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
      comment: { type: String },
      rating: { type: Number, required: true },
      createdAt: { type: Date, default: Date.now },
    },
  ],
  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  status: {
    type: String,
    enum: ["active", "suspended", "deleted"],
    default: "active",
  },
  createdAt: { type: Date, default: Date.now },
  complaints: [
    {
      complaintId: { type: mongoose.Schema.Types.ObjectId },
      complaintDescription: { type: String },
      complaintTitle: { type: String },
      complaintDate: { type: Date, default: Date.now },
      status: { type: String, default: "pending" }, // Status of the complaint (e.g., pending, resolved)
    },
  ],
});

module.exports = mongoose.model("User", userSchema);
