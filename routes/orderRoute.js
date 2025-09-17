const express = require("express");
const router = express.Router();
const { verifyToken, verifyAdmin } = require("../middleware/authmiddleware");
const {
  createOrder,
  getOrder,
  updateOrder,
  deleteOrder,
  getAllOrders,
  getAllOrdersAdmin,
  getOrderAdmin,
  sendTrackingId,
  getFailedOrdersAdmin,
  saveRazorpayDetails,
  getOrderDetialRazorPay,
  updateOrderAdditionalDetails,
  sendShippingEmail,
  sendOutForDeliveryEmail,
  sendOrderDeliveredEmail,
  getOrdersByUser,
  downloadUserEmails,
  toggleOrderFlag
} = require("../controllers/orderController");

// Create a new order
router.post("/", verifyToken, createOrder);

// Get all orders for a user

router.get("/", verifyToken, getAllOrders);

// Get an order by ID
router.get("/:id", getOrder);

// Update an order by ID
router.put("/:id", verifyAdmin, updateOrder);

// Delete an order by ID
router.delete("/:id", verifyAdmin, deleteOrder);

// Get all orders for admin
router.get("/admin/get-order", getAllOrdersAdmin);
// Get all failed orders for admin
router.get("/admin/get-failed-orders", verifyAdmin, getFailedOrdersAdmin);
router.get("/admin/get-single-order/:id", verifyAdmin, getOrderAdmin);
// Get Razorpay details
router.post("/razorpay/:id", verifyAdmin, getOrderDetialRazorPay);
// Save Razorpay details
router.post("/save-razorpay/:orderId", verifyAdmin, saveRazorpayDetails);
router.put("/admin/send-tracking-id/:id", verifyAdmin, sendTrackingId);

router.put("/:id/update-details", updateOrderAdditionalDetails);

// Send shipping email
router.post("/send-shipping-email/:id", verifyAdmin, sendShippingEmail);
// Send out for delivery email
router.post("/send-out-for-delivery-email/:id", verifyAdmin, sendOutForDeliveryEmail);
// Send order delivered email
router.post("/send-order-delivered-email/:id", verifyAdmin, sendOrderDeliveredEmail);
// Get orders by user criteria
router.get("/admin/get-user-orders", verifyToken, getOrdersByUser);


// Download user emails 
router.get("/admin/download-user-emails", verifyAdmin, downloadUserEmails);
// Toggle orderListed/orderShipped/orderDelivered
router.put("/admin/toggle-flag/:id", verifyAdmin, toggleOrderFlag);

module.exports = router;
