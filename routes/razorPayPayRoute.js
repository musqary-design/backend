const express = require("express");
const router = express.Router();
const {
  createOrder,
  verifyPayment,
  resendOrderMail,
  createMagicOrder,
  createComboOrder,
  razorpayWebhook
} = require("../controllers/razorpayOrderCreate");

router.post("/create-order", createOrder);
router.post("/create-magic-order", createMagicOrder);
router.post("/create-magic-combo-order", createComboOrder);
router.post("/verify-payment", verifyPayment);
router.post("/resend-order-mail", resendOrderMail);
router.post("/razorpay-webhook", razorpayWebhook);

module.exports = router;
