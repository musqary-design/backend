const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  images: [{ type: String }],
  productId: { type: String, required: true },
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
      comment: { type: String },
    },
  ],
  category: [{ type: String }], // Changed to an array
  createdAt: { type: Date, default: Date.now },
  sku: { type: String },
  gender: { type: String },
  popularity: { type: Number, default: 0 },
  onSale: { type: Boolean, default: false },
  isSpecial: { type: Boolean, default: false },
  preeBook: { type: Boolean, default: false },
  comboPrice: { type: Number, default: 0 }, // Price for the combo if applicable
});

const comboSchema = new mongoose.Schema({
  title: { type: String, required: true }, // Title of the combo
  imageUrl: { type: String }, // Image URL for the combo
  thumbnailUrl: { type: String }, // Thumbnail URL for the combo
  description: { type: String, required: true }, // Description of the combo
  products: { type: [productSchema], required: true }, // Array of products in the combo
  isPrepaidOnly: { type: Boolean, default: true }, // Indicates if the combo is prepaid only
  isActive: { type: Boolean, default: true }, // Indicates if the combo is currently active
  totalPrice: { type: Number, required: true }, // Total price of the combo
  createdAt: { type: Date, default: Date.now }, // Timestamp for when the combo was created
  updatedAt: { type: Date, default: Date.now }, // Timestamp for when the combo was last updated
  isStarred: { type: Boolean, default: false }, // Indicates if the combo is starred
});

// Middleware to update the `updatedAt` field before saving
comboSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model("Combo", comboSchema);
