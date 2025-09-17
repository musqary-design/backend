const express = require("express");
const {
  verifyWebhook,
  handleWebhookEvents,
} = require("../controllers/whatsAppController");

const router = express.Router();

// Verify webhook callback
router.get("/webhook/whatsapp", verifyWebhook);

// Handle WhatsApp webhook events
router.post("/webhook/whatsapp", handleWebhookEvents);

module.exports = router;
