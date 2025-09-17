const mongoose = require("mongoose");

const trafficSchema = new mongoose.Schema({
  month: { type: String, required: true, unique: true }, // e.g., "2025-04"
  traffic: { type: Number, default: 0 }, // Monthly traffic count (page views)

  // Daily traffic counts for the month (page views) ( this is also the daily unique visitors count )
  dailyTraffic: {
    type: Map,
    of: Number,
    default: {},
  },

  // Daily session counts for the month (unique sessions)
  dailySessions: {
    type: Map,
    of: Number,
    default: {},
  },
});

module.exports = mongoose.model("Traffic", trafficSchema);