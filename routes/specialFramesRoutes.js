const express = require("express");
const {
  createSpecialFrames,
  getSpecialFramesById,
  getSpecialFrames,
  deleteSpecialFrames,
  updateSpecialFrames,
  toggleSpecialFramesStatus,
  updateSpecialFramesOrder,
  generateThumbnailsForExistingSpecialFrames,
} = require("../controllers/specialFramesController");
const {
  multipleUpload,
  singleUpload,
} = require("../controllers/uploadController");
const { verifyAdmin } = require("../middleware/authmiddleware");

const router = express.Router();

// Route to create a new special frame
router.post("/admin/add", verifyAdmin, singleUpload, createSpecialFrames);

// Route to get all special frames
router.get("/get", getSpecialFrames);

// Route to get a special frame by ID
router.get("/get/:id", getSpecialFramesById);

// Route to update a special frame by ID
router.put("/admin/update/:id", verifyAdmin, singleUpload, updateSpecialFrames);

// Route to delete a special frame by ID
router.delete("/admin/delete/:id", verifyAdmin, deleteSpecialFrames);

// Route to toggle the status of a special frame by ID
router.patch("/:id/toggle-status", verifyAdmin, toggleSpecialFramesStatus);

// Route to update order of special frames
router.put("/update-order", updateSpecialFramesOrder);

// Route to generate thumbnails for existing SpecialFrames
// router.post("/generate-thumbnails", generateThumbnailsForExistingSpecialFrames);

module.exports = router;
