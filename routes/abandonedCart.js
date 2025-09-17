const express = require("express");
const router = express.Router();
const {
  createAbandonedCart,
  deleteAbandonedCart,
  getAbandonedCarts,
} = require("../controllers/abandonedCart");
const { verifyToken, verifyAdmin } = require("../middleware/authmiddleware");

// Create a new abandoned cart
router.post("/", verifyToken, createAbandonedCart);

// Get all abandoned carts for a user
router.get("/", verifyAdmin, getAbandonedCarts);

// Delete an abandoned cart by ID
router.delete("/:id", verifyAdmin, deleteAbandonedCart);


module.exports = router;
