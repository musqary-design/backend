// services/metaConversions.ts
const axios = require("axios");
const crypto = require("crypto");

const PIXEL_ID = process.env.META_PIXEL_ID; // "1977991416358607"
const ACCESS_TOKEN = process.env.META_ACCESS_TOKEN; // Your system user access token
const API_VERSION = "v23.0"; // Latest stable version


function buildFbc(fbclid) {
  if (!fbclid) return null; // only build if fbclid exists
  const timestamp = Math.floor(Date.now() / 1000);
  return `fb.1.${timestamp}.${fbclid}`;
}

/**
 * Send a purchase event to Meta Conversions API
 */
async function sendMetaPurchaseEvent(order) {
  try {
    if (!PIXEL_ID || !ACCESS_TOKEN) {
      throw new Error("Missing META_PIXEL_ID or META_ACCESS_TOKEN");
    }


    // Extract product IDs
    const productIds = order.products.map(
      (p) => p.product?._id?.toString() || p.product
    );

    // Construct event
    const event = {
      data: [
        {
          event_name: "Purchase",
          event_time: Math.floor(Date.now() / 1000), // Unix timestamp
          event_source_url:
            "https://www.dripdrip.in/order-success/" + order._id,
          action_source: "website",

          user_data: {
            em: order.email
              ? [hashSHA256(order.email.trim().toLowerCase())]
              : [],
            ph: order.shippingAddress?.phoneNumber
              ? [hashSHA256(order.shippingAddress.phoneNumber)]
              : [],
            client_user_agent: order.userAgent || "server-event", // If you capture UA in requests
            fbc: buildFbc(order.utmParams.Fbclid) || null, // ✅ fb click id
          },

          custom_data: {
            content_name: order.products.map((p) => p.name).join(", "),
            content_ids: productIds,
            content_type: "product",
            currency: "INR",
            value: order.totalAmount,
            order_id: order._id.toString(),
          },
        },
      ],
      // test_event_code: "TEST44103", // ✅ correct place
    };

    // Send event to Meta CAPI
    const response = await axios.post(
      `https://graph.facebook.com/${API_VERSION}/${PIXEL_ID}/events`,
      event,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${ACCESS_TOKEN}`,
        },
      }
    );
    // console.log("Meta CAPI response:", response.data);
    return response.data;
  } catch (error) {
    throw error;
  }
}

// Utility: SHA256 hashing for user data (required by Meta)
function hashSHA256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

module.exports = {
  sendMetaPurchaseEvent,
};
