const mongoose = require("mongoose");

const analyticsSchema = new mongoose.Schema({
  totalProducts: { type: Number, default: 0 }, // Total number of products in the system
  totalUsers: { type: Number, default: 0 }, // Total number of registered users
  totalOrders: { type: Number, default: 0 }, // Total number of orders placed
  totalRevenue: { type: Number, default: 0 }, // Total revenue generated
  totalPendingOrders: { type: Number, default: 0 }, // Total number of pending orders
  totalAbandonedCarts: { type: Number, default: 0 }, // Total number of abandoned carts
  totalCategories: { type: Number, default: 0 }, // Total number of categories
  totalReviews: { type: Number, default: 0 }, // Total number of product reviews
  totalComplaints: { type: Number, default: 0 }, // Total number of complaints
  totalWishlistItems: { type: Number, default: 0 }, // Total number of items in wishlists
  totalDiscountedProducts: { type: Number, default: 0 }, // Total number of products with discounts
  totalImages: { type: Number, default: 0 }, // Total number of images uploaded
  totalCoupons: { type: Number, default: 0 }, // Total number of coupons created
  lastUpdated: { type: Date, default: Date.now }, // Timestamp for the last update
});

module.exports = mongoose.model("Analytics", analyticsSchema);