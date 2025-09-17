const DailyAnalytics = require("../models/dailyAnalytics");
const Order = require("../models/order");
const AbandonedCart = require("../models/abandonedCart");
const Traffic = require("../models/traffic");
const User = require("../models/user");

// Get sessions from Traffic model
const getSessionsFromTraffic = async (targetDate) => {
  const monthStr = targetDate.toISOString().substring(0, 7); // YYYY-MM
  const dayKey = targetDate.toISOString().slice(0, 10); // YYYY-MM-DD
  
  console.log(`Looking for traffic data - Month: ${monthStr}, Day: ${dayKey}`);
  
  // First, let's see what traffic data actually exists
  const allTrafficData = await Traffic.find({}).lean();
  console.log(`Total traffic records in database: ${allTrafficData.length}`);
  
  if (allTrafficData.length > 0) {
    console.log('Available traffic months:', allTrafficData.map(t => t.month));
  }
  
  const trafficData = await Traffic.findOne({ month: monthStr });
  console.log(`Traffic data found for ${monthStr}:`, trafficData ? 'Yes' : 'No');
  
  if (trafficData) {
    // Handle both Map and plain object formats for sessions
    const sessionsValue = trafficData.dailySessions?.get?.(dayKey) || trafficData.dailySessions?.[dayKey];
    console.log(`Daily sessions for ${dayKey}:`, sessionsValue);
    
    // Handle both Map and plain object formats for traffic
    const trafficValue = trafficData.dailyTraffic?.get?.(dayKey) || trafficData.dailyTraffic?.[dayKey];
    console.log(`Daily traffic for ${dayKey}:`, trafficValue);
    
    console.log(`All daily traffic keys:`, trafficData.dailyTraffic ? Object.keys(trafficData.dailyTraffic) : 'None');
    console.log(`All daily session keys:`, trafficData.dailySessions ? Object.keys(trafficData.dailySessions) : 'None');
  }
  
  // Handle both Map and plain object formats
  let totalSessions = 0;
  let uniqueVisitors = 0;
  
  if (trafficData) {
    // Try Map methods first, then object property access
    totalSessions = trafficData.dailySessions?.get?.(dayKey) || trafficData.dailySessions?.[dayKey] || 0;
    uniqueVisitors = trafficData.dailyTraffic?.get?.(dayKey) || trafficData.dailyTraffic?.[dayKey] || 0;
    
    // If no sessions data exists, use traffic data as sessions (fallback)
    if (totalSessions === 0 && uniqueVisitors > 0) {
      console.log(`No session data found, using traffic data as sessions fallback`);
      totalSessions = uniqueVisitors;
    }
  }
  
  console.log(`Final result - Sessions: ${totalSessions}, Visitors: ${uniqueVisitors}`);
  
  return {
    totalSessions,
    uniqueVisitors
  };
};

// Use Order.checkoutLeft for abandoned checkouts
const computeAbandonedCheckouts = async (startOfDay, endOfDay) => {
  // Orders where checkout was abandoned
  const abandonedOrders = await Order.find({
    createdAt: { $gte: startOfDay, $lte: endOfDay },
    checkoutLeft: true
  });

  // Also include from AbandonedCart model
  const abandonedCarts = await AbandonedCart.find({
    createdAt: { $gte: startOfDay, $lte: endOfDay }
  });

  return {
    count: abandonedOrders.length + abandonedCarts.length,
    value: abandonedOrders.reduce((sum, order) => sum + order.totalAmount, 0) +
           abandonedCarts.reduce((sum, cart) => sum + (cart.totalPrice || 0), 0)
  };
};

// Completed orders (not abandoned)
const computeOrderMetrics = async (startOfDay, endOfDay) => {
  const orders = await Order.find({
    createdAt: { $gte: startOfDay, $lte: endOfDay },
    status: { $nin: ["Cancelled", "Refunded"] },
    checkoutLeft: { $ne: true } // Exclude abandoned checkouts
  });

  const totalOrders = orders.length;
  const totalRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  return { totalOrders, totalRevenue, averageOrderValue };
};

// Top products from actual orders
const computeTopProducts = async (startOfDay, endOfDay, limit = 10) => {
  const pipeline = [
    {
      $match: {
        createdAt: { $gte: startOfDay, $lte: endOfDay },
        status: { $nin: ["Cancelled", "Refunded"] },
        checkoutLeft: { $ne: true }
      }
    },
    { $unwind: "$products" },
    {
      $group: {
        _id: "$products.product",
        productName: { $first: "$products.name" },
        quantitySold: { $sum: "$products.quantity" },
        revenue: { $sum: { $multiply: ["$products.quantity", "$products.price"] } }
      }
    },
    { $sort: { quantitySold: -1 } },
    { $limit: limit },
    {
      $project: {
        productId: "$_id",
        productName: 1,
        quantitySold: 1,
        revenue: 1,
        _id: 0
      }
    }
  ];

  return await Order.aggregate(pipeline);
};

// Geographic data from order shipping addresses
const computeSessionsByLocation = async (startOfDay, endOfDay) => {
  const pipeline = [
    {
      $match: {
        createdAt: { $gte: startOfDay, $lte: endOfDay },
        "shippingAddress.city": { $exists: true, $ne: null }
      }
    },
    {
      $group: {
        _id: {
          city: "$shippingAddress.city",
          state: "$shippingAddress.state",
          country: "$shippingAddress.country"
        },
        sessions: { $sum: 1 } // Using orders as proxy for sessions
      }
    },
    {
      $project: {
        city: "$_id.city",
        state: "$_id.state",
        country: "$_id.country",
        sessions: 1,
        _id: 0
      }
    },
    { $sort: { sessions: -1 } },
    { $limit: 15 }
  ];

  return await Order.aggregate(pipeline);
};

const computeNewCustomers = async (startOfDay, endOfDay) => {
  return await User.countDocuments({
    createdAt: { $gte: startOfDay, $lte: endOfDay }
  });
};

// Aggregate top products from multiple days
const aggregateTopProducts = (analytics) => {
  const productMap = new Map();
  
  analytics.forEach(day => {
    day.topSellingProducts.forEach(product => {
      const key = product.productId.toString();
      if (productMap.has(key)) {
        const existing = productMap.get(key);
        existing.quantitySold += product.quantitySold;
        existing.revenue += product.revenue;
      } else {
        // Create clean object without Mongoose properties
        productMap.set(key, {
          productId: product.productId,
          productName: product.productName,
          quantitySold: product.quantitySold,
          revenue: product.revenue
        });
      }
    });
  });

  return Array.from(productMap.values())
    .sort((a, b) => b.quantitySold - a.quantitySold)
    .slice(0, 10);
};

// Aggregate geographic data from multiple days
const aggregateGeographicData = (analytics) => {
  const locationMap = new Map();
  
  analytics.forEach(day => {
    day.sessionsByLocation.forEach(location => {
      const key = `${location.city}-${location.state}-${location.country}`;
      if (locationMap.has(key)) {
        locationMap.get(key).sessions += location.sessions;
      } else {
        // Create clean object without Mongoose properties
        locationMap.set(key, {
          city: location.city,
          state: location.state,
          country: location.country,
          sessions: location.sessions
        });
      }
    });
  });

  return Array.from(locationMap.values())
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, 15);
};

const getEmptyDashboard = () => {
  return {
    totalSessions: 0,
    uniqueVisitors: 0,
    totalRevenue: 0,
    totalOrders: 0,
    averageOrderValue: 0,
    abandonedCheckouts: { count: 0, value: 0 },
    topSellingProducts: [],
    sessionsByLocation: [],
    conversionRate: 0,
    dateRange: { start: null, end: null, days: 0 }
  };
};

// Main function to compute daily analytics
const computeDailyAnalytics = async (targetDate) => {
  try {
    const dateStr = targetDate.toISOString().split('T')[0];
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    console.log(`Computing analytics for ${dateStr}...`);

    // 1. Website Sessions (from Traffic model)
    const sessionData = await getSessionsFromTraffic(targetDate);
    
    // 3. Abandoned Checkouts (from Order.checkoutLeft = true)
    const abandonedData = await computeAbandonedCheckouts(startOfDay, endOfDay);
    
    // 4. Orders and Revenue
    const orderData = await computeOrderMetrics(startOfDay, endOfDay);
    
    // 5. Top Selling Products
    const topProducts = await computeTopProducts(startOfDay, endOfDay);
    
    // 6. Sessions by Location (from order addresses)
    const geoData = await computeSessionsByLocation(startOfDay, endOfDay);

    // 7. New Customers
    const newCustomers = await computeNewCustomers(startOfDay, endOfDay);

    const analyticsData = {
      date: dateStr,
      totalSessions: sessionData.totalSessions,
      uniqueVisitors: sessionData.uniqueVisitors,
      abandonedCheckouts: abandonedData,
      totalOrders: orderData.totalOrders,
      totalRevenue: orderData.totalRevenue,
      averageOrderValue: orderData.averageOrderValue,
      topSellingProducts: topProducts,
      sessionsByLocation: geoData,
      newCustomers: newCustomers,
      conversionRate: sessionData.totalSessions > 0 ? 
        (orderData.totalOrders / sessionData.totalSessions) * 100 : 0,
      computedAt: new Date()
    };

    const result = await DailyAnalytics.findOneAndUpdate(
      { date: dateStr },
      analyticsData,
      { upsert: true, new: true }
    );

    console.log(`Analytics computed successfully for ${dateStr}`);
    return result;

  } catch (error) {
    console.error(`Error computing analytics for ${targetDate}:`, error);
    throw error;
  }
};

// Dashboard analytics for date range
const getDashboardAnalytics = async (days = 30) => {
  try {
    const endDate = new Date();
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - days + 1);

    const start = startDate.toISOString().split('T')[0];
    const end = endDate.toISOString().split('T')[0];

    console.log(`Dashboard analytics date range: ${start} to ${end}`);

    const analytics = await DailyAnalytics.find({
      date: { $gte: start, $lte: end }
    }).sort({ date: -1 }).lean(); // 👈 Added .lean() to get plain objects
    
    console.log(`Found ${analytics.length} analytics records`);
    
    if (analytics.length === 0) {
      console.log("No analytics data found, returning empty dashboard");
      return getEmptyDashboard();
    }

    // Aggregate the data
    const aggregated = {
      totalSessions: analytics.reduce((sum, day) => sum + day.totalSessions, 0),
      uniqueVisitors: analytics.reduce((sum, day) => sum + day.uniqueVisitors, 0),
      totalRevenue: analytics.reduce((sum, day) => sum + day.totalRevenue, 0),
      totalOrders: analytics.reduce((sum, day) => sum + day.totalOrders, 0),
      averageOrderValue: 0,
      abandonedCheckouts: {
        count: analytics.reduce((sum, day) => sum + day.abandonedCheckouts.count, 0),
        value: analytics.reduce((sum, day) => sum + day.abandonedCheckouts.value, 0)
      },
      topSellingProducts: aggregateTopProducts(analytics),
      sessionsByLocation: aggregateGeographicData(analytics),
      conversionRate: 0,
      dateRange: {
        start: start,
        end: end,
        days: days
      }
    };

    aggregated.averageOrderValue = aggregated.totalOrders > 0 ? 
      aggregated.totalRevenue / aggregated.totalOrders : 0;
    
    aggregated.conversionRate = aggregated.totalSessions > 0 ? 
      (aggregated.totalOrders / aggregated.totalSessions) * 100 : 0;

    return aggregated;
  } catch (error) {
    console.error("Error getting dashboard analytics:", error);
    throw error;
  }
};

// Get analytics for specific date range
const getAnalyticsRange = async (startDate, endDate) => {
  try {
    const start = startDate.toISOString().split('T')[0];
    const end = endDate.toISOString().split('T')[0];

    return await DailyAnalytics.find({
      date: { $gte: start, $lte: end }
    }).sort({ date: -1 }).lean(); // 👈 Added .lean() to get plain objects
  } catch (error) {
    console.error("Error getting analytics range:", error);
    throw error;
  }
};

// Compute analytics for missing days based on available traffic data
const computeMissingAnalytics = async () => {
  try {
    console.log("Checking for missing analytics...");
    
    // Get all traffic records
    const trafficRecords = await Traffic.find({}).lean();
    console.log(`Found ${trafficRecords.length} traffic records`);
    
    let totalComputed = 0;
    
    for (const trafficRecord of trafficRecords) {
      const { month, dailyTraffic, dailySessions } = trafficRecord;
      console.log(`Processing traffic record for month: ${month}`);
      console.log(`dailyTraffic type:`, typeof dailyTraffic);
      console.log(`dailySessions type:`, typeof dailySessions);
      
      // Handle different formats of dailyTraffic
      let trafficEntries = [];
      
      if (dailyTraffic && typeof dailyTraffic === 'object') {
        if (dailyTraffic instanceof Map) {
          // If it's a Map, use Map.entries()
          trafficEntries = Array.from(dailyTraffic.entries());
        } else {
          // If it's a plain object, use Object.entries()
          trafficEntries = Object.entries(dailyTraffic);
        }
      }
      
      console.log(`Found ${trafficEntries.length} daily traffic entries for ${month}`);
      
      // Process each day in this month that has traffic data
      for (const [dayKey, trafficCount] of trafficEntries) {
        if (trafficCount > 0) {
          console.log(`Checking day: ${dayKey} with traffic: ${trafficCount}`);
          
          // Check if analytics already exists for this day
          const existingAnalytics = await DailyAnalytics.findOne({ date: dayKey });
          
          if (!existingAnalytics) {
            console.log(`Computing missing analytics for ${dayKey} (traffic: ${trafficCount})`);
            
            try {
              const targetDate = new Date(dayKey + 'T00:00:00.000Z');
              await computeDailyAnalytics(targetDate);
              totalComputed++;
              console.log(`✅ Successfully computed analytics for ${dayKey}`);
            } catch (computeError) {
              console.error(`❌ Error computing analytics for ${dayKey}:`, computeError.message);
            }
          } else {
            console.log(`Analytics already exists for ${dayKey} (sessions: ${existingAnalytics.totalSessions}, visitors: ${existingAnalytics.uniqueVisitors})`);
          }
        }
      }
    }
    
    console.log(`Computed analytics for ${totalComputed} missing days`);
    return totalComputed;
    
  } catch (error) {
    console.error("Error computing missing analytics:", error);
    throw error;
  }
};

// Enhanced dashboard analytics that computes missing data if needed
const getDashboardAnalyticsWithCompute = async (days = 30) => {
  try {
    // First, try to get dashboard analytics normally
    let result = await getDashboardAnalytics(days);
    
    // If no data found or very low numbers, compute missing analytics
    if (result.totalSessions === 0 && result.uniqueVisitors === 0) {
      console.log("No analytics data found, computing missing analytics...");
      await computeMissingAnalytics();
      
      // Try again after computing
      result = await getDashboardAnalytics(days);
    }
    
    return result;
  } catch (error) {
    console.error("Error getting dashboard analytics with compute:", error);
    throw error;
  }
};

// Force recompute existing analytics for days with traffic data
const recomputeExistingAnalytics = async () => {
  try {
    console.log("Recomputing existing analytics with correct traffic data...");
    
    // Get all traffic records
    const trafficRecords = await Traffic.find({}).lean();
    console.log(`Found ${trafficRecords.length} traffic records`);
    
    let totalRecomputed = 0;
    
    for (const trafficRecord of trafficRecords) {
      const { month, dailyTraffic } = trafficRecord;
      console.log(`Processing traffic record for month: ${month}`);
      
      // Handle different formats of dailyTraffic
      let trafficEntries = [];
      
      if (dailyTraffic && typeof dailyTraffic === 'object') {
        if (dailyTraffic instanceof Map) {
          trafficEntries = Array.from(dailyTraffic.entries());
        } else {
          trafficEntries = Object.entries(dailyTraffic);
        }
      }
      
      console.log(`Found ${trafficEntries.length} daily traffic entries for ${month}`);
      
      // Process each day in this month that has traffic data
      for (const [dayKey, trafficCount] of trafficEntries) {
        if (trafficCount > 0) {
          console.log(`Recomputing analytics for ${dayKey} with traffic: ${trafficCount}`);
          
          try {
            // Force recompute by deleting existing and creating new
            await DailyAnalytics.deleteOne({ date: dayKey });
            
            const targetDate = new Date(dayKey + 'T00:00:00.000Z');
            const newAnalytics = await computeDailyAnalytics(targetDate);
            totalRecomputed++;
            
            console.log(`✅ Recomputed analytics for ${dayKey} - Sessions: ${newAnalytics.totalSessions}, Visitors: ${newAnalytics.uniqueVisitors}`);
          } catch (computeError) {
            console.error(`❌ Error recomputing analytics for ${dayKey}:`, computeError.message);
          }
        }
      }
    }
    
    console.log(`Recomputed analytics for ${totalRecomputed} days`);
    return totalRecomputed;
    
  } catch (error) {
    console.error("Error recomputing existing analytics:", error);
    throw error;
  }
};

module.exports = {
  computeDailyAnalytics,
  getDashboardAnalytics,
  getAnalyticsRange,
  getSessionsFromTraffic,
  computeAbandonedCheckouts,
  computeOrderMetrics,
  computeTopProducts,
  computeSessionsByLocation,
  computeNewCustomers,
  computeMissingAnalytics,
  getDashboardAnalyticsWithCompute,
  recomputeExistingAnalytics
};
