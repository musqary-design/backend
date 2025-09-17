const axios = require("axios");
const crypto = require("crypto");
const Order = require("../models/order");
const Cart = require("../models/cart");
const { createResponse } = require("../utility/responseUtil");

const initiatePayment = async (req, res) => {
  const { orderId } = req.body;
  if (!orderId) {
    return res.status(400).json({ error: "Order ID is required" });
  }

  try {
    const order = await Order.findById(orderId).populate("products.product");
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    // Ensure merchantTransactionId length is less than 35 characters
    const merchantTransactionId = `txn_${order._id}_${Date.now()}`.slice(0, 34);

    // Ensure merchantUserId length is less than 36 characters
    const merchantUserId = order.user.toString().slice(0, 35);

    const payload = {
      merchantId: process.env.PHONEPE_MERCHANT_ID,
      merchantTransactionId,
      amount: order.totalAmount * 100, // Amount in paise
      merchantUserId,
      name: order.shippingAddress.name,
      redirectUrl: `${process.env.BACKEND_URL}/api/pay/paymentCallback/${orderId}`,
      redirectMode: "POST",
      mobileNumber: order.shippingAddress.phoneNumber,
      paymentInstrument: {
        type: "PAY_PAGE",
      },
    };

    const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString(
      "base64"
    );

    // Update checksum calculation formula
    const checksum =
      crypto
        .createHash("sha256")
        .update(payloadBase64 + "/pg/v1/pay" + process.env.PHONEPE_SALT_KEY)
        .digest("hex") +
      "###" +
      process.env.PHONEPE_SALT_INDEX;

    const response = await axios.post(
      `${process.env.PHONEPE_BASE_URL}/pg/v1/pay`,
      { request: payloadBase64 },
      {
        headers: {
          "Content-Type": "application/json",
          "X-VERIFY": checksum,
          accept: "application/json",
        },
      }
    );

    if (response.data.success) {
      res.json({
        redirectUrl: response.data.data.instrumentResponse.redirectInfo.url,
      });
    } else {
      res
        .status(400)
        .json({ error: "Payment initiation failed", details: response.data });
    }
  } catch (error) {
    res.status(500).json({ error: "Internal Server Error", details: error });
  }
};

const paymentCallback = async (req, res) => {
  const orderId = req.params.orderId;
  const { merchantId, transactionId, merchantOrderId } = req.body;

  try {
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const keyIndex = process.env.PHONEPE_SALT_INDEX;
    const saltKey = process.env.PHONEPE_SALT_KEY;

    const path = `/pg/v1/status/${merchantId}/${transactionId}`;
    const stringToHash = path + saltKey;
    const sha256 = crypto
      .createHash("sha256")
      .update(stringToHash)
      .digest("hex");
    const checksum = sha256 + "###" + keyIndex;

    const options = {
      method: "GET",
      url: `${process.env.PHONEPE_BASE_URL}${path}`,
      headers: {
        "Content-Type": "application/json",
        "X-VERIFY": checksum,
        accept: "application/json",
        "X-MERCHANT-ID": process.env.PHONEPE_MERCHANT_ID,
      },
    };

    // check payment status
    const response = await axios.request(options);

    if (response.data.data.state == "PENDING") {
      order.paymentStatus = "Pending";
      order.transactionId = transactionId;
      order.status = "Pending";
      res.redirect(
        `${process.env.FRONTEND_URL}/payment-status?status=failed&orderId=${orderId}`
      );
    }
    // Check for other payment statuses

    if (response.data.data.state == "COMPLETED") {
      order.paymentStatus = "Completed";
      order.transactionId = transactionId;
      order.status = "Processing";
      res.redirect(
        `${process.env.FRONTEND_URL}/payment-status?status=success&orderId=${orderId}`
      );
      // Remove items from cart

      const cart = await Cart.findOne({ user: order.user });
      if (cart) {
        order.products.forEach((orderedProduct) => {
          cart.items = cart.items.filter(
            (cartItem) =>
              cartItem.product.toString() !== orderedProduct.product.toString()
          );
        });
        await cart.save();
      }
    } else {
      order.paymentStatus = "Failed";
      order.status = "Cancelled";
      res.redirect(
        `${process.env.FRONTEND_URL}/payment-status?status=failed&orderId=${orderId}`
      );
    }
    await order.save();
    return;
  } catch (error) {
    console.error("Error in payment callback:", error);
    // Handle error response
    if (error.response) {
      console.error("Error Response:", error.response.data);
    }

    res.redirect(
      `${process.env.FRONTEND_URL}/payment-status?status=failed&orderId=${orderId}`
    );
  }
};
module.exports = {
  initiatePayment,
  paymentCallback,
};
