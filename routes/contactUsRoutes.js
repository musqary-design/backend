const express = require("express");
const {
  createContactUs,
  getContactUsQueries,
  deleteContactUsQuery,
} = require("../controllers/contactUsController");
// const { verifyAdmin } = require("../middleware/authmiddleware");

const router = express.Router();

// Route to create a new contact us query
router.post("/add", createContactUs);

// Route to get all contact us queries
router.get("/get" , getContactUsQueries);
// Route to delete a contact us query
router.delete("/:id", deleteContactUsQuery);

module.exports = router;