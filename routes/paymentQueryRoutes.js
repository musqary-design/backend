const express = require("express");
const {
  createPaymentQuery,
  getPaymentQueries,
  deletePaymentQuery,
} = require("../controllers/payementQueryController");
const { singleUpload } = require("../controllers/uploadController");
const router = express.Router();

// Route to create a new payment query
router.post("/add", singleUpload, createPaymentQuery);

// Route to get all payment queries
router.get("/get", getPaymentQueries);
// Route to delete a payment query
router.delete("/:id", deletePaymentQuery);

module.exports = router;
