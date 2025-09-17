const Analytics = require("../models/analytics");
const {
  getDashboardAnalytics,
  getAnalyticsRange,
  computeDailyAnalytics,
  getDashboardAnalyticsWithCompute,
  computeMissingAnalytics,
  recomputeExistingAnalytics
} = require("../services/analyticsService");
const { backfillMissingAnalytics } = require("../utility/cronJobs");
const CacheService = require("../services/cacheService");

// Get fast dashboard analytics (cached)
const getDashboardAnalyticsController = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const cacheKey = CacheService.generateAnalyticsKey('dashboard', { days });
    
    // Try to get from cache first
    let analytics = CacheService.get(cacheKey);
    
    if (!analytics) {
      // If not in cache, fetch from database with auto-compute missing data
      analytics = await getDashboardAnalyticsWithCompute(parseInt(days));
      
      // Cache the result for 30 minutes
      CacheService.setAnalytics(cacheKey, analytics, 'dashboard');
    }
    
    res.status(200).json({
      success: true,
      data: analytics,
      cached: true,
      generatedAt: new Date(),
      fromCache: analytics === CacheService.get(cacheKey) // Check if returned from cache
    });
    
  } catch (error) {
    console.error("Error fetching dashboard analytics:", error);
    res.status(500).json({ 
      success: false,
      message: "Error fetching analytics data", 
      error: error.message 
    });
  }
};

// Get analytics for specific date range
const getAnalyticsRangeController = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Please provide startDate and endDate"
      });
    }

    const cacheKey = CacheService.generateAnalyticsKey('range', { startDate, endDate });
    
    // Try to get from cache first
    let analytics = CacheService.get(cacheKey);
    
    if (!analytics) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      
      analytics = await getAnalyticsRange(start, end);
      
      // Cache for 1 hour since date ranges are more specific
      CacheService.setAnalytics(cacheKey, analytics, 'daily');
    }
    
    res.status(200).json({
      success: true,
      data: analytics,
      cached: true,
      fromCache: analytics === CacheService.get(cacheKey)
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: "Error fetching analytics range", 
      error: error.message 
    });
  }
};

// Force recompute analytics for specific date (admin only)
const recomputeAnalytics = async (req, res) => {
  try {
    const { date } = req.body;
    
    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Please provide date to recompute"
      });
    }

    const targetDate = new Date(date);
    const result = await computeDailyAnalytics(targetDate);
    
    // Clear related cache entries when data is recomputed
    const keys = CacheService.keys();
    keys.forEach(key => {
      if (key.includes('analytics:')) {
        CacheService.del(key);
      }
    });
    
    res.status(200).json({
      success: true,
      message: "Analytics recomputed successfully",
      data: result,
      cacheCleared: true
    });
    
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: "Error recomputing analytics", 
      error: error.message 
    });
  }
};

// Manual backfill for missing analytics (admin only)
const backfillAnalytics = async (req, res) => {
  try {
    const { days = 30 } = req.body;
    
    console.log(`Starting manual backfill for ${days} days...`);
    await backfillMissingAnalytics(parseInt(days));
    
    // Clear analytics cache after backfill
    const keys = CacheService.keys();
    keys.forEach(key => {
      if (key.includes('analytics:')) {
        CacheService.del(key);
      }
    });
    
    res.status(200).json({
      success: true,
      message: `Backfill completed for ${days} days`,
      cacheCleared: true
    });
    
  } catch (error) {
    console.error("Error in manual backfill:", error);
    res.status(500).json({ 
      success: false,
      message: "Error in backfill", 
      error: error.message 
    });
  }
};

// Cache management endpoint (admin only)
const manageCacheController = async (req, res) => {
  try {
    const { action } = req.body; // 'clear', 'stats', 'keys'
    
    switch (action) {
      case 'clear':
        CacheService.flush();
        res.status(200).json({
          success: true,
          message: "Cache cleared successfully"
        });
        break;
        
      case 'stats':
        const stats = CacheService.getStats();
        res.status(200).json({
          success: true,
          data: stats
        });
        break;
        
      case 'keys':
        const keys = CacheService.keys();
        res.status(200).json({
          success: true,
          data: keys
        });
        break;
        
      default:
        res.status(400).json({
          success: false,
          message: "Invalid action. Use 'clear', 'stats', or 'keys'"
        });
    }
    
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: "Error managing cache", 
      error: error.message 
    });
  }
};

// Legacy endpoint (keep for backward compatibility)
const getAnalytics = async (req, res) => {
  try {
    const analytics = await Analytics.findOne(); // Assuming there's only one analytics document
    if (!analytics) {
      return res.status(404).json({ message: "Analytics data not found" });
    }
    res.status(200).json(analytics);
  } catch (error) {
    res.status(500).json({ message: "Error fetching analytics data", error });
  }
};

// Compute missing analytics from traffic data (admin only)
const computeMissingAnalyticsController = async (req, res) => {
  try {
    console.log("Starting compute missing analytics...");
    
    const computedCount = await computeMissingAnalytics();
    
    // Clear analytics cache after computing
    const keys = CacheService.keys();
    keys.forEach(key => {
      if (key.includes('analytics:')) {
        CacheService.del(key);
      }
    });
    
    res.status(200).json({
      success: true,
      message: `Computed analytics for ${computedCount} missing days`,
      computedDays: computedCount,
      cacheCleared: true
    });
    
  } catch (error) {
    console.error("Error computing missing analytics:", error);
    res.status(500).json({ 
      success: false,
      message: "Error computing missing analytics", 
      error: error.message 
    });
  }
};

// Recompute existing analytics with correct traffic data (admin only)
const recomputeExistingAnalyticsController = async (req, res) => {
  try {
    console.log("Starting recompute existing analytics...");
    
    const recomputedCount = await recomputeExistingAnalytics();
    
    // Clear analytics cache after recomputing
    const keys = CacheService.keys();
    keys.forEach(key => {
      if (key.includes('analytics:')) {
        CacheService.del(key);
      }
    });
    
    res.status(200).json({
      success: true,
      message: `Recomputed analytics for ${recomputedCount} days with traffic data`,
      recomputedDays: recomputedCount,
      cacheCleared: true
    });
    
  } catch (error) {
    console.error("Error recomputing existing analytics:", error);
    res.status(500).json({ 
      success: false,
      message: "Error recomputing existing analytics", 
      error: error.message 
    });
  }
};

module.exports = { 
  getAnalytics,
  getDashboardAnalyticsController,
  getAnalyticsRangeController,
  recomputeAnalytics,
  backfillAnalytics,
  manageCacheController,
  computeMissingAnalyticsController,
  recomputeExistingAnalyticsController
};