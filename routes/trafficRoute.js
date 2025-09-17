const express = require("express");
const Traffic = require("../models/traffic");

const router = express.Router();

// 🔼 POST: Increment traffic for the current month (page views/unique visitors)
router.post("/", async (req, res) => {
  try {
    const currentDate = new Date();
    const currentMonth = currentDate.toISOString().slice(0, 7); // Format: "YYYY-MM"
    const currentDay = currentDate.toISOString().slice(0, 10); // Format: "YYYY-MM-DD"

    const trafficRecord = await Traffic.findOneAndUpdate(
      { month: currentMonth },
      {
        $inc: { traffic: 1, [`dailyTraffic.${currentDay}`]: 1 },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({ success: true, traffic: trafficRecord });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 🎯 NEW: POST: Increment session count for the current month
router.post("/session", async (req, res) => {
  try {
    const currentDate = new Date();
    const currentMonth = currentDate.toISOString().slice(0, 7); // Format: "YYYY-MM"
    const currentDay = currentDate.toISOString().slice(0, 10); // Format: "YYYY-MM-DD"

    const trafficRecord = await Traffic.findOneAndUpdate(
      { month: currentMonth },
      {
        $inc: { [`dailySessions.${currentDay}`]: 1 },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({ success: true, session: trafficRecord });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 👀 GET: Fetch current traffic stats (all months or specific month)
router.get("/", async (req, res) => {
  try {
    const { month, day } = req.query;

    let trafficData;

    if (day) {
      // Get traffic for a specific day
      const record = await Traffic.findOne({ month: day.slice(0, 7) });
      trafficData = record ? { 
        day, 
        traffic: record.dailyTraffic.get(day) || 0,
        sessions: record.dailySessions.get(day) || 0 
      } : null;
    } else if (month) {
      // Get traffic for a specific month
      trafficData = await Traffic.findOne({ month });
    } else {
      // Get all traffic data
      trafficData = await Traffic.find().sort({ month: 1 });
    }

    res.status(200).json({ success: true, traffic: trafficData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 🔍 DEBUG: Get detailed traffic data for debugging
router.get("/debug", async (req, res) => {
  try {
    const allTraffic = await Traffic.find({}).lean();
    
    const debugInfo = allTraffic.map(record => ({
      month: record.month,
      totalMonthlyTraffic: record.traffic,
      dailyTrafficKeys: record.dailyTraffic ? Object.keys(record.dailyTraffic) : [],
      dailySessionKeys: record.dailySessions ? Object.keys(record.dailySessions) : [],
      sampleDailyTraffic: record.dailyTraffic ? Object.fromEntries(
        Object.entries(record.dailyTraffic).slice(0, 5)
      ) : {},
      sampleDailySessions: record.dailySessions ? Object.fromEntries(
        Object.entries(record.dailySessions).slice(0, 5)
      ) : {}
    }));

    res.status(200).json({ 
      success: true, 
      totalRecords: allTraffic.length,
      debugInfo 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;