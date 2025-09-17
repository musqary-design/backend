const DailyAnalytics = require("../models/dailyAnalytics");

// Check which dates are missing analytics
const checkMissingAnalytics = async (days = 30) => {
  try {
    const missingDates = [];
    
    for (let i = 1; i <= days; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const exists = await DailyAnalytics.findOne({ date: dateStr });
      if (!exists) {
        missingDates.push(dateStr);
      }
    }
    
    console.log(`Missing analytics for ${missingDates.length} days:`, missingDates);
    return missingDates;
  } catch (error) {
    console.error("Error checking missing analytics:", error);
    throw error;
  }
};

module.exports = { checkMissingAnalytics };
