const express = require("express");
const router = express.Router();
const { verifyAdmin } = require("../middleware/authmiddleware");
const {
  createCategory,
  getCategory,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController");

// Route to create a new category
router.post("/admin/add", verifyAdmin, createCategory);
// Route to get all categories
router.get("/get-category", getCategory);
// Route to update a category by ID
router.put("/admin/update/:id", verifyAdmin, updateCategory);
// Route to delete a category by ID
router.delete("/admin/delete/:id", verifyAdmin, deleteCategory);

module.exports = router;
