const mongoose = require("mongoose");

const dailyAnalyticsSchema = new mongoose.Schema({
  date: { 
    type: String, 
    required: true, 
    unique: true 
  }, // Format: "YYYY-MM-DD"
  
  // Basic metrics
  totalSessions: { type: Number, default: 0 },
  uniqueVisitors: { type: Number, default: 0 },
  
  // E-commerce metrics
  abandonedCheckouts: { 
    count: { type: Number, default: 0 },
    value: { type: Number, default: 0 }
  },
  
  totalOrders: { type: Number, default: 0 },
  totalRevenue: { type: Number, default: 0 },
  averageOrderValue: { type: Number, default: 0 },
  
  // Top products
  topSellingProducts: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    productName: { type: String },
    quantitySold: { type: Number },
    revenue: { type: Number }
  }],
  
  // Geographic data (from order addresses)
  sessionsByLocation: [{
    city: { type: String },
    state: { type: String },
    country: { type: String },
    sessions: { type: Number }
  }],
  
  newCustomers: { type: Number, default: 0 },
  conversionRate: { type: Number, default: 0 },
  
  computedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("DailyAnalytics", dailyAnalyticsSchema);
