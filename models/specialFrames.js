const mongoose = require("mongoose");

const specialFramesSchema = new mongoose.Schema({
  name: { type: String, required: true },
  productUrl: { type: String, required: false },
  imageUrl: { type: String, required: true },
  thumbnailUrl: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  isVideo: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("SpecialFrames", specialFramesSchema);
