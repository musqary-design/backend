const {
  confirmOrderById,
  cancelOrderById,
} = require("./razorpayOrderCreate");

// Verify webhook callback
const verifyWebhook = (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  // Verify the token
  if (mode && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    console.log("Webhook verified successfully");
    return res.status(200).send(challenge);
  } else {
    console.error("Webhook verification failed");
    return res.sendStatus(403);
  }
};

// Handle WhatsApp webhook events
const handleWebhookEvents = async (req, res) => {
  try {
    const message = req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

    if (message?.type === "button") {
      const phone = message.from;
      const payload = message.button?.payload; // e.g., "confirm:order_123456"

      const [action, orderId] = payload.split(":");

      if (action === "confirm") {
        await confirmOrderById(phone, orderId);
      } else if (action === "cancel") {
        await cancelOrderById(phone, orderId);
      }
    }

    res.sendStatus(200);
  } catch (err) {
    console.error("Webhook error:", err);
    res.sendStatus(500);
  }
};

module.exports = {
  verifyWebhook,
  handleWebhookEvents,
};
