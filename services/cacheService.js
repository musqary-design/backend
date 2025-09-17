const NodeCache = require("node-cache");

// Create cache instance
// stdTTL: standard time to live in seconds
// checkperiod: period in seconds to automatically delete expired keys
const cache = new NodeCache({ 
  stdTTL: 3600, // 1 hour default TTL
  checkperiod: 600, // Check every 10 minutes for expired keys
  useClones: false // Better performance, but be careful with object mutations
});

class CacheService {
  
  // Set cache with custom TTL
  static set(key, value, ttl = null) {
    try {
      if (ttl) {
        cache.set(key, value, ttl);
      } else {
        cache.set(key, value);
      }
      console.log(`Cache SET: ${key}`);
      return true;
    } catch (error) {
      console.error(`Cache SET error for key ${key}:`, error);
      return false;
    }
  }

  // Get cache value
  static get(key) {
    try {
      const value = cache.get(key);
      if (value !== undefined) {
        console.log(`Cache HIT: ${key}`);
        return value;
      }
      console.log(`Cache MISS: ${key}`);
      return null;
    } catch (error) {
      console.error(`Cache GET error for key ${key}:`, error);
      return null;
    }
  }

  // Delete cache key
  static del(key) {
    try {
      const success = cache.del(key);
      console.log(`Cache DEL: ${key} - ${success ? 'Success' : 'Not found'}`);
      return success;
    } catch (error) {
      console.error(`Cache DEL error for key ${key}:`, error);
      return false;
    }
  }

  // Check if key exists
  static has(key) {
    try {
      return cache.has(key);
    } catch (error) {
      console.error(`Cache HAS error for key ${key}:`, error);
      return false;
    }
  }

  // Get all cache keys
  static keys() {
    try {
      return cache.keys();
    } catch (error) {
      console.error('Cache KEYS error:', error);
      return [];
    }
  }

  // Clear all cache
  static flush() {
    try {
      cache.flushAll();
      console.log('Cache FLUSH: All keys cleared');
      return true;
    } catch (error) {
      console.error('Cache FLUSH error:', error);
      return false;
    }
  }

  // Get cache statistics
  static getStats() {
    try {
      return cache.getStats();
    } catch (error) {
      console.error('Cache STATS error:', error);
      return null;
    }
  }

  // Cache with TTL based on data type
  static setAnalytics(key, value, type = 'dashboard') {
    let ttl;
    
    switch (type) {
      case 'dashboard':
        ttl = 1800; // 30 minutes for dashboard analytics
        break;
      case 'products':
        ttl = 3600; // 1 hour for product analytics
        break;
      case 'realtime':
        ttl = 300; // 5 minutes for real-time data
        break;
      case 'daily':
        ttl = 86400; // 24 hours for daily computed data
        break;
      default:
        ttl = 1800; // 30 minutes default
    }
    
    return this.set(key, value, ttl);
  }

  // Generate cache key for analytics
  static generateAnalyticsKey(endpoint, params = {}) {
    const paramString = Object.keys(params)
      .sort()
      .map(key => `${key}=${params[key]}`)
      .join('&');
    
    return `analytics:${endpoint}:${paramString}`;
  }
}

// Cache event listeners for monitoring
cache.on('set', (key, value) => {
  console.log(`Cache event - SET: ${key}`);
});

cache.on('del', (key, value) => {
  console.log(`Cache event - DEL: ${key}`);
});

cache.on('expired', (key, value) => {
  console.log(`Cache event - EXPIRED: ${key}`);
});

module.exports = CacheService;
