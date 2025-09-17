const Order = require("../models/order"); // Add this at the top
const express = require("express");

const getShippingInfo = async (req, res) => {
  const { order_id, razorpay_order_id, email, contact, addresses } = req.body;

  // Validate addresses
  if (!addresses || addresses.length === 0) {
    console.error("No addresses provided");
    return res.status(400).json({ error: "No addresses provided" });
  }

  // Fetch the order to check preBook status
  let order = null;
  if (razorpay_order_id) {
    order = await Order.findOne({ transactionId: razorpay_order_id });
    if (!order) {
      order = await Order.findOne({
        transactionId: `order_${razorpay_order_id}`,
      });
    }
  }

  const normalizedEmail = email?.toLowerCase(); // Normalize email

  if (order) {
    // Update the order with email and contact
    order.email = normalizedEmail;
    order.shippingAddress.phoneNumber = contact;
    await order.save();
  }

  const isPreBook = order?.preBook === true;
  const isPrepaidOnly = order?.isPrepaidOnly;

  const response = {
    addresses: addresses.map((addr) => {
      return {
        id: "1",
        zipcode: addr.zipcode,
        state_code: addr.state_code,
        country: addr.country,
        shipping_methods: [
          {
            id: "1",
            description: "Express Delivery",
            name: "Express Delivery",
            serviceable: true,
            shipping_fee: 0,
            cod: !(isPreBook || isPrepaidOnly),
            cod_fee: 9900,
          },
        ],
      };
    }),
  };

  res.json(response);
};

module.exports = {
  getShippingInfo,
};
