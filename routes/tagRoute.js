const express = require("express");
const router = express.Router();
const { verifyAdmin } = require("../middleware/authmiddleware");
const {
  createTag,
  deleteTag,
  getTags,
  updateTag,
} = require("../controllers/tagController");

// Route to create a new category
router.post("/admin/add", verifyAdmin, createTag);
// Route to get all categories
router.get("/get-tags", getTags);
// Route to update a category by ID
router.put("/admin/update/:id", verifyAdmin, updateTag);
// Route to delete a category by ID
router.delete("/admin/delete/:id", verifyAdmin, deleteTag);


module.exports = router;