const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  discountPercentage: { type: Number, required: true, min: 0, max: 100 },
  minPurchaseAmount: { type: Number, required: true, min: 0 },
  isActive: { type: Boolean, default: true },
});


const Coupon = mongoose.model("Coupon", couponSchema);