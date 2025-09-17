const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  shortDescription: { type: String },
  images: [{ type: String }], // Original image URLs
  thumbnails: [{ type: String }], // Thumbnail image URLs
  sizeVariations: [
    {
      size: { type: String, required: true },
      stock: { type: Number, required: true },
    },
  ],
  outOfStock: { type: Boolean, default: false },
  tags: [{ type: String }],
  colorVariations: [
    {
      color: { type: String },
      image: { type: String },
      stock: { type: Number },
    },
  ],
  originalPrice: { type: Number, required: true },
  discountedPrice: { type: Number },  
  ratings: { type: Number, default: 0 },
  reviews: [
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      name: { type: String },
      title: { type: String },
      comment: { type: String },
      rating: { type: Number, required: true },
      certifiedBuyer: { type: Boolean, default: false },
      createdAt: { type: Date, default: Date.now },
    },
  ],
  averageRating: { type: Number, default: 0 },
  category: [{ type: String }], // Changed to an array
  createdAt: { type: Date, default: Date.now },
  sku: { type: String },
  gender: { type: String },
  popularity: { type: Number, default: 0 },
  unlist: { type: Boolean, default: false },
  careGuide: { type: String },
  coreFeatures: { type: String },
  onSale: { type: Boolean, default: false },
  priority: [
    {
      category: String,
      order: Number,
    },
  ],
  isSpecial: { type: Boolean, default: false },
  preeBook: { type: Boolean, default: false },
  specialSale: { type: Boolean, default: false },
  specialSaleDiscount: { type: Number, default: 0 },
});

module.exports = mongoose.model("Product", productSchema);
