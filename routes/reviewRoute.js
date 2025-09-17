const express = require("express");
const passport = require("passport");
const {
  getProductReviews,
  editReview,
  addFakeReview,
  addReview,
  deleteReview,
  getAllReviewsAdmin,
  adminEditReview,
  adminDeleteReview,
  addBulkFakeReviews
} = require("../controllers/reviewsController");
const { verifyToken, verifyAdmin } = require("../middleware/authmiddleware");

const router = express.Router();

router.post("/", verifyToken, addReview);
router.get("/:productId", getProductReviews);
router.put("/:productId/:reviewId", verifyToken, editReview);
router.delete("/:productId/:reviewId", verifyToken, deleteReview);
router.post("/fake", verifyAdmin, addFakeReview);
router.post("/bulk/:productId", verifyAdmin, addBulkFakeReviews);
router.get("/admin/:productId", verifyAdmin, getAllReviewsAdmin);
router.put("/admin/:productId/:reviewId", verifyAdmin, adminEditReview);
router.delete("/admin/:productId/:reviewId", verifyAdmin, adminDeleteReview);

module.exports = router;
