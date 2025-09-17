const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema({
  url: { type: String, required: true }, // URL of the uploaded image
  uploadedAt: { type: Date, default: Date.now }, // Timestamp of upload
});

module.exports = mongoose.model("singleImage", imageSchema);