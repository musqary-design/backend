const express = require("express");
const {
  createCombo,
  updateCombo,
  deleteCombo,
  getAllCombos,
  toggleStarredCombo,
} = require("../controllers/comboController");
const {
  multipleUpload,
  singleUpload,
} = require("../controllers/uploadController");

const router = express.Router();

// Route to create a new combo
router.post("/add", singleUpload, createCombo);

// Route to update an existing combo
router.put("/update/:id", singleUpload, updateCombo);

// Route to delete a combo
router.delete("/delete/:id", deleteCombo);

// Route to get all combos
router.get("/get", getAllCombos);

// Route to toggle the starred status of a combo
router.put("/toggle-starred/:id", toggleStarredCombo);

module.exports = router;
