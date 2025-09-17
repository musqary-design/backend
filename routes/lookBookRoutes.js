const express = require("express");
const {
  createLookBook,
  getLookBookById,
  getLookBook,
  deleteLookBook,
  updateLookBook,
  toggleLookBookStatus,
  updateLookBookOrder,
  generateThumbnailsForExistingLookBooks,
} = require("../controllers/lookBookController");
const {
  multipleUpload,
  singleUpload,
} = require("../controllers/uploadController");
const { verifyAdmin } = require("../middleware/authmiddleware");

const router = express.Router();

// Route to create a new collaboration
router.post("/admin/add", verifyAdmin, singleUpload, createLookBook);

// Route to get all collaborations
router.get("/get", getLookBook);

// Route to get a collaboration by ID
router.get("/get/:id", getLookBookById);

// Route to update a collaboration by ID
router.put("/admin/update/:id", verifyAdmin, singleUpload, updateLookBook);

// Route to delete a collaboration by ID

router.delete("/admin/delete/:id", verifyAdmin, deleteLookBook);

// Route to toggle the status of a collaboration by ID
router.patch("/:id/toggle-status", verifyAdmin, toggleLookBookStatus);

router.put("/update-order", updateLookBookOrder);

// Route to generate thumbnails for existing LookBooks
// router.post("/generate-thumbnails",generateThumbnailsForExistingLookBooks);

module.exports = router;
