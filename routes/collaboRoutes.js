const express = require("express");
const {
  createCollabo,
  getCollaboById,
  getCollabos,
  deleteCollabo,
  updateCollabo,
  toggleCollaboStatus,
  updateCollaboOrder,
} = require("../controllers/collaboContoller");
const {
  multipleUpload,
  singleUpload,
} = require("../controllers/uploadController");
const { verifyAdmin } = require("../middleware/authmiddleware");

const router = express.Router();

// Route to create a new collaboration
router.post("/admin/add", verifyAdmin, singleUpload, createCollabo);

// Route to get all collaborations
router.get("/get", getCollabos);

// Route to get a collaboration by ID
router.get("/get/:id", getCollaboById);

// Route to update a collaboration by ID
router.put("/admin/update/:id", verifyAdmin, singleUpload, updateCollabo);

// Route to delete a collaboration by ID

router.delete("/admin/delete/:id", verifyAdmin, deleteCollabo);

// Route to toggle the status of a collaboration by ID
router.patch("/:id/toggle-status", verifyAdmin, toggleCollaboStatus);

router.put("/update-order", updateCollaboOrder);

module.exports = router;
