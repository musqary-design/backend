const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema({
  url: { type: String, required: true }, // URL of the uploaded image
  uploadedAt: { type: Date, default: Date.now }, // Timestamp of upload
  usedInProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }], // Products using this image
});

module.exports = mongoose.model("Image", imageSchema);