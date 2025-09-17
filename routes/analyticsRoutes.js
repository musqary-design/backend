const express = require("express");
const {
  getAnalytics,
  getDashboardAnalyticsController,
  getAnalyticsRangeController,
  recomputeAnalytics,
  backfillAnalytics,
  manageCacheController,
  computeMissingAnalyticsController,
  recomputeExistingAnalyticsController
} = require("../controllers/analyticsController");
const { verifyAdmin } = require("../middleware/authmiddleware");

const router = express.Router();

// New fast analytics endpoints
router.get("/dashboard", verifyAdmin, getDashboardAnalyticsController);
router.get("/range", verifyAdmin, getAnalyticsRangeController);
router.post("/recompute", verifyAdmin, recomputeAnalytics);
router.post("/backfill", verifyAdmin, backfillAnalytics);
router.post("/compute-missing", verifyAdmin, computeMissingAnalyticsController);
router.post("/recompute-existing", verifyAdmin, recomputeExistingAnalyticsController);
router.post("/cache", verifyAdmin, manageCacheController);

// Legacy endpoint
router.get("/", verifyAdmin, getAnalytics);

module.exports = router;
