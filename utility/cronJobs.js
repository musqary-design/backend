const cron = require("node-cron");
const { computeDailyAnalytics } = require("../services/analyticsService");
const DailyAnalytics = require("../models/dailyAnalytics");
const CacheService = require("../services/cacheService");

// Setup cron job for daily analytics computation
const setupAnalyticsCron = () => {
  // Run daily at 1:00 AM to compute previous day's analytics
  cron.schedule("0 1 * * *", async () => {
    try {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      console.log("Starting daily analytics computation...");
      await computeDailyAnalytics(yesterday);
      
      // Clear analytics cache after daily computation
      console.log("Clearing analytics cache...");
      const keys = CacheService.keys();
      let clearedCount = 0;
      keys.forEach(key => {
        if (key.includes('analytics:')) {
          CacheService.del(key);
          clearedCount++;
        }
      });
      
      console.log(`Daily analytics computation completed successfully. Cleared ${clearedCount} cache entries.`);
      
    } catch (error) {
      console.error("Error in daily analytics cron job:", error);
    }
  });

  console.log("Analytics cron job scheduled to run daily at 1:00 AM");
};

// Backfill missing analytics data
const backfillMissingAnalytics = async (days = 30) => {
  try {
    console.log("Checking for missing analytics data...");
    
    for (let i = 1; i <= days; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const exists = await DailyAnalytics.findOne({ date: dateStr });
      if (!exists) {
        console.log(`Computing missing analytics for ${dateStr}...`);
        await computeDailyAnalytics(date);
        
        // Add a small delay to avoid overwhelming the database
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    console.log("Backfill completed");
  } catch (error) {
    console.error("Error in backfill:", error);
  }
};

// Manual function to compute analytics for a specific date
const computeAnalyticsForDate = async (dateString) => {
  try {
    const date = new Date(dateString);
    console.log(`Computing analytics for ${dateString}...`);
    const result = await computeDailyAnalytics(date);
    console.log(`Analytics computed for ${dateString}:`, result);
    return result;
  } catch (error) {
    console.error(`Error computing analytics for ${dateString}:`, error);
    throw error;
  }
};

module.exports = { 
  setupAnalyticsCron, 
  backfillMissingAnalytics,
  computeAnalyticsForDate
};
