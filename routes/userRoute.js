const express = require("express");
const router = express.Router();
const { verifyAdmin } = require("../middleware/authmiddleware");
const {
  getAllUsers,
  getUserDetailById,
  getOrdersByUser,
  getAllUserEmailsInXLSX,
  getAllOrderDetails,
  getPrepaidUserEmailsInXLSX
} = require("../controllers/userController");

// Route to get all users with pagination
router.get("/admin/get-users", verifyAdmin, getAllUsers);
// Route to get user details by ID
router.get("/admin/get-user/:id", verifyAdmin, getUserDetailById);
// Route to get orders by user
router.get("/get-orders", getOrdersByUser);
// Route to get all user emails in XML format
router.get("/admin/get-all-user-emails", verifyAdmin, getAllUserEmailsInXLSX);
// Route to get all order details in CSV format
router.get("/admin/get-all-order-details", verifyAdmin, getAllOrderDetails);
// Route to get prepaid user emails in XLSX format
router.get("/admin/get-prepaid-user-emails",  getPrepaidUserEmailsInXLSX);

module.exports = router;
