const jwt = require("jsonwebtoken");
const User = require("../models/user");
const Address = require("../models/address");
const Product = require("../models/product");
const razorpay = require("../config/razorpay");
const { createResponse } = require("../utility/responseUtil");
const Order = require("../models/order");
const crypto = require("crypto");
const { sendEmail } = require("../utility/emailUtil");
const generateOrderPlacedEmail = require("../templates/orderPlacedTemplate");
const Combo = require("../models/combo");
const axios = require("axios");
const { sendMetaPurchaseEvent } = require("./metaConversion");

const createOrder = async (req, res) => {
  try {
    const {
      productIds, // Accept an array of product IDs
      quantities, // Corresponding quantities for each product
      selectedSizes, // Corresponding sizes for each product
      referal,
      paymentMethod,
      newUser,
      addressId,
      couponCode, // Coupon code from the request
      utmParams,
    } = req.body;

    if (!Array.isArray(productIds) || productIds.length === 0) {
      return createResponse(
        res,
        400,
        null,
        "Product IDs must be an array and cannot be empty"
      );
    }

    const token = req.headers.authorization?.split(" ")[1];
    let userId = null;
    let address = null;

    // If token is available, extract user ID and fetch address
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      userId = decoded.id;

      if (addressId) {
        address = await Address.findOne({ _id: addressId, user: userId });
        if (!address) {
          return createResponse(res, 404, null, "Address not found");
        }
      }
    } else {
      // Handle new user or existing user logic
      const {
        email,
        fullName,
        phoneNumber,
        alternatePhoneNumber,
        locality,
        street,
        landmark,
        city,
        state,
        zipCode,
        country,
      } = newUser;

      let user = await User.findOne({ email });
      if (!user) {
        // Create a new user
        user = new User({ name: fullName, email, role: "customer" });
        await user.save();
      }
      userId = user._id;

      // Check if address already exists for the user
      address = await Address.findOne({
        user: userId,
        street,
        city,
        state,
        zip_code: zipCode,
      });

      if (!address) {
        // Create a new address
        address = new Address({
          user: userId,
          name: fullName,
          country,
          zip_code: zipCode,
          phone_number: phoneNumber,
          alternate_phone_number: alternatePhoneNumber,
          street,
          locality,
          landmark,
          city,
          state,
        });
        await address.save();
      }
    }

    // Fetch product details and calculate total amount

    // Apply coupon discount if applicable
    if (
      couponCode === "DRIP10" &&
      totalAmount > 2999 &&
      paymentMethod == "RAZORPAY"
    ) {
      totalAmount *= 0.9; // Apply 10% discount
    }

    if (paymentMethod === "COD") {
      const totalProducts = quantities.reduce((sum, qty) => sum + qty, 0);
      if (totalProducts <= 2) totalAmount += 85;
      else if (totalProducts === 3) totalAmount += 100;
      else if (totalProducts === 4) totalAmount += 115;
      else if (totalProducts >= 5) totalAmount += 130;
    }

    const amountInPaise = Math.round(totalAmount * 100); // Ensure the amount is an integer
    const orderPayload = {
      amount: amountInPaise,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const razorpayOrder = await razorpay.orders.create(orderPayload);

    const user = await User.findById(userId);

    const newOrder = new Order({
      user: userId,
      products,
      totalAmount,
      paymentMethod,
      couponCode,
      paymentStatus: "Pending",
      transactionId: razorpayOrder.id,
      receipt: razorpayOrder.receipt,
      shippingAddress: {
        fullName: address.name,
        locality: address.locality,
        city: address.city,
        street: address.street,
        landmark: address.landmark,
        alternatePhoneNumber: address.alternate_phone_number,
        state: address.state,
        zipCode: address.zip_code,
        country: address.country,
        phoneNumber: address.phone_number,
      },
      referal,
      email: user.email,
      utmParams: {
        Source: utmParams?.Source,
        Placement: utmParams?.Placement,
        CampaignName: utmParams?.CampaignName,
        AdSetName: utmParams?.AdSetName,
        AdName: utmParams?.AdName,
        CampaignID: utmParams?.CampaignID,
        Term: utmParams?.Term,
        Fbclid: utmParams?.Fbclid,
      },
    });

    await newOrder.save();
    const emailContent = generateOrderPlacedEmail({
      orderId: newOrder.transactionId,
      products: newOrder.products,
      totalAmount: newOrder.totalAmount,
      paymentStatus: newOrder.paymentStatus,
      paymentMethod: newOrder.paymentMethod,
    });

    if (paymentMethod === "COD") {
      sendEmail(user.email, "Your Order Has Been Placed!", emailContent);
    }

    return createResponse(res, 200, newOrder, "Order created successfully");
  } catch (error) {
    console.error("Razorpay Order Error:", error);
    return createResponse(
      res,
      500,
      null,
      "Order creation failed",
      error.message
    );
  }
};

const createMagicOrder = async (req, res) => {
  try {
    const {
      productIds,
      quantities,
      selectedSizes,
      utmParams,
      referal,
      insta_handle,
    } = req.body;

    let totalAmount = 0;
    const products = [];
    const lineItems = [];
    let hasPreBook = false; // Flag to check if any product is preeBook

    for (let i = 0; i < productIds.length; i++) {
      const productId = productIds[i];
      const quantity = quantities[i];
      const selectedSize = selectedSizes[i];

      const product = await Product.findById(productId);
      if (!product)
        return createResponse(
          res,
          404,
          null,
          `Product not found for ID: ${productId}`
        );

      if (!product.sizeVariations.some((size) => size.size === selectedSize))
        return createResponse(
          res,
          404,
          null,
          `Size not available for product ID: ${productId}`
        );

      if (product.outOfStock)
        return createResponse(
          res,
          400,
          null,
          `Product is out of stock for ID: ${productId}`
        );

      // Check if product is preeBook
      if (product.preeBook) {
        hasPreBook = true;
      }

      // Add product details to the order
      products.push({
        product: productId,
        name: product.name,
        size: selectedSize,
        quantity,
        price: product.discountedPrice,
        image: encodeURI(product.images?.[0] || product.images?.[1]),
      });

      // Add line item for Razorpay payload
      lineItems.push({
        sku: product.sku.slice(0, 128),
        variant_id: selectedSize,
        price: product.originalPrice * 100,
        offer_price: product.discountedPrice * 100,
        tax_amount: 0,
        quantity,
        name: product.name,
        weight: 200,
        dimensions: {
          length: 300, // Example dimensions, adjust as needed
          width: 250,
          height: 30,
        },
        image_url: encodeURI(product.images?.[0] || product.images?.[1]),
        product_url: `https://dripdrip.in/product/${productId}`,
        notes: {
          gender: product.gender,
          onSale: product.onSale,
        },
      });
      totalAmount += product.discountedPrice * quantity;
    }

    const amount = totalAmount * 100;

    const orderPayload = {
      amount,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
      line_items_total: amount,
      line_items: lineItems,
    };

    const razorpayOrder = await razorpay.orders.create(orderPayload);

    // Save the order in the database
    const newOrder = new Order({
      products,
      totalAmount: amount / 100,
      paymentStatus: "Pending",
      transactionId: razorpayOrder.id,
      utmParams: {
        Source: utmParams?.Source,
        Placement: utmParams?.Placement,
        CampaignName: utmParams?.CampaignName,
        AdSetName: utmParams?.AdSetName,
        AdName: utmParams?.AdName,
        CampaignID: utmParams?.CampaignID,
        Term: utmParams?.Term,
        Fbclid: utmParams?.Fbclid,
      },
      referal,
      checkoutLeft: true,
      insta_handle: insta_handle,
      preBook: hasPreBook, // Set preBook flag in order
    });

    await newOrder.save();

    return createResponse(
      res,
      200,
      razorpayOrder,
      "Order created successfully"
    );
  } catch (error) {
    console.error("Razorpay Order Error:", error);
    return createResponse(
      res,
      500,
      null,
      "Order creation failed",
      error.message
    );
  }
};

const createComboOrder = async (req, res) => {
  try {
    const {
      comboId,
      products: selectedProducts,
      utmParams,
      referal,
      insta_handle,
    } = req.body;

    const combo = await Combo.findById(comboId);
    if (!combo) {
      return createResponse(res, 404, null, "Combo not found");
    }

    if (
      !Array.isArray(selectedProducts) ||
      selectedProducts.length !== combo.products.length
    ) {
      return createResponse(
        res,
        400,
        null,
        "Selected products must match the number of products in the combo"
      );
    }

    let totalAmount = 0;
    const products = [];
    const lineItems = [];
    let hasPreBook = false;

    for (let i = 0; i < combo.products.length; i++) {
      const comboProduct = combo.products[i];
      const selectedProduct = selectedProducts.find(
        (p) => p.productId === comboProduct.productId.toString()
      );

      if (!selectedProduct) {
        return createResponse(
          res,
          400,
          null,
          `Missing selected product for ID: ${comboProduct.productId}`
        );
      }

      const product = await Product.findById(comboProduct.productId); // Ensure product info is fetched
      if (!product) {
        return createResponse(
          res,
          404,
          null,
          `Product not found for ID: ${comboProduct.productId}`
        );
      }

      if (
        !product.sizeVariations.some(
          (size) => size.size === selectedProduct.size
        )
      ) {
        return createResponse(
          res,
          404,
          null,
          `Size ${selectedProduct.size} not available for product ID: ${product._id}`
        );
      }

      if (product.outOfStock) {
        return createResponse(
          res,
          400,
          null,
          `Product is out of stock for ID: ${product._id}`
        );
      }

      products.push({
        product: product._id,
        name: product.name,
        size: selectedProduct.size,
        quantity: 1,
        price: comboProduct.comboPrice, // Use comboProduct.comboPrice instead
        image: encodeURI(product.thumbnails?.[0] || product.images?.[0]),
      });

      lineItems.push({
        sku: product.sku.slice(0, 128),
        variant_id: selectedProduct.size,
        price: product.originalPrice * 100,
        offer_price: comboProduct.comboPrice * 100, // Use comboProduct.comboPrice instead
        tax_amount: 0,
        quantity: 1,
        name: product.name,
        weight: 200,
        dimensions: {
          length: 300,
          width: 250,
          height: 30,
        },
        image_url: encodeURI(product.images?.[0] || product.images?.[1]),
        product_url: `https://dripdrip.in/product/${product._id}`,
        notes: {
          gender: product.gender,
          onSale: product.onSale,
        },
      });

      totalAmount += comboProduct.comboPrice; // Use comboProduct.comboPrice instead
    }

    const amount = totalAmount * 100;

    const orderPayload = {
      amount,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
      line_items_total: amount,
      line_items: lineItems,
    };

    const razorpayOrder = await razorpay.orders.create(orderPayload);

    const newOrder = new Order({
      products,
      totalAmount: amount / 100,
      paymentStatus: "Pending",
      transactionId: razorpayOrder.id,
      utmParams: {
        Source: utmParams?.Source,
        Placement: utmParams?.Placement,
        CampaignName: utmParams?.CampaignName,
        AdSetName: utmParams?.AdSetName,
        AdName: utmParams?.AdName,
        CampaignID: utmParams?.CampaignID,
        Term: utmParams?.Term,
        Fbclid: utmParams?.Fbclid,
      },
      referal,
      checkoutLeft: true,
      insta_handle,
      preBook: hasPreBook, // Only set to true if combo has preBook products
      comboOrder: true, // Mark this as a combo order
      isPrepaidOnly: combo.isPrepaidOnly, // ✅ Use combo's isPrepaidOnly value instead of hardcoding
    });

    console.log(newOrder.preBook, newOrder.isPrepaidOnly);

    await newOrder.save();

    return createResponse(
      res,
      200,
      razorpayOrder,
      "Combo order created successfully"
    );
  } catch (error) {
    console.error("Combo Order Error:", error);
    return createResponse(
      res,
      500,
      null,
      "Order creation failed",
      error.message
    );
  }
};

//! to save the order details after payment confirmation
const saveRazorpayOrderDetails = async (razorpayResponse, transactionId) => {
  try {
    const {
      amount,
      amount_due,
      cod_fee,
      amount_paid,
      offers,
      customer_details: {
        email,
        contact,
        shipping_address: { name, line1, line2, city, state, zipcode, country },
      },
    } = razorpayResponse;

    const normalizedEmail = email?.toLowerCase(); // Normalize email
    // Find the existing order by transactionId
    const order = await Order.findOne({ transactionId });
    if (!order) {
      throw new Error("Order not found for the given transaction ID");
    }

    // Check if a user exists with the provided email
    let user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      // Create a new user if not found
      user = new User({
        name,
        email: normalizedEmail,
        phone: contact,
        role: "customer",
      });
      await user.save();
    }

    // Determine the payment method
    const paymentMethod = amount_paid != 0 ? "PREPAID" : "COD";

    // Update the order details
    order.user = user._id;
    order.email = normalizedEmail;
    order.totalAmount =
      paymentMethod === "PREPAID" ? amount / 100 : (amount_due + cod_fee) / 100;
    order.paymentStatus = amount_paid != 0 ? "Completed" : "Pending";
    order.amountPaid = amount_paid / 100;
    order.paymentMethod = paymentMethod;
    order.shippingAddress = {
      fullName: name,
      street: line1,
      locality: line2,
      city,
      state,
      zipCode: zipcode,
      country,
      landmark: razorpayResponse?.shipping_address?.landmark || "",
      phoneNumber: contact,
    };
    order.checkoutLeft = false; // Mark as not a checkout left order
    order.orderNotes = razorpayResponse?.notes?.order_instructions || null;
    await order.save();
    return order;
  } catch (error) {
    console.error("Error updating Razorpay order details:", error);
    throw new Error("Failed to update Razorpay order details");
  }
};


//! to verify the payment
const verifyPayment = async (req, res) => {
  try {
    const { orderId, paymentId, signature } = req.body;

    const order = await Order.findOne({ transactionId: orderId });
    if (!order) {
      return createResponse(res, 404, null, "Order not found");
    }

    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    if (generatedSignature === signature) {
      const razorpayOrder = await razorpay.orders.fetch(orderId);
      if (!razorpayOrder) {
        return createResponse(res, 404, null, "Razorpay order not found");
      }
      await saveRazorpayOrderDetails(razorpayOrder, orderId);
      order.razorpayTransactionId = paymentId; // Update the transaction ID
      order.status = "Processing"; // Update the order status
      await order.save();

      const updatedOrder = await Order.findById(order._id);
      const emailContent = generateOrderPlacedEmail({
        orderId: updatedOrder.transactionId,
        products: updatedOrder.products,
        totalAmount: updatedOrder.totalAmount,
        paymentStatus: updatedOrder.paymentStatus,
        paymentMethod: updatedOrder.paymentMethod,
      });
      // only send the email for cod orders, because for prepaid orders, the payment confirmation is handled through the webhook
      if (updatedOrder.paymentMethod.toLowerCase() === "cod") {
        sendEmail(
          updatedOrder.email,
          "Your Order Has Been Placed!",
          emailContent
        );
        if (updatedOrder?.referal == "meta") {
          sendMetaPurchaseEvent(updatedOrder);
        }
      }
      const navigateOrderId = order._id;

      return createResponse(
        res,
        200,
        { updatedOrder, navigateOrderId },
        "Payment verified successfully"
      );
    } else {
      return createResponse(res, 400, null, "Payment verification failed");
    }
  } catch (error) {
    console.error("Payment Verification Error:", error);
    return createResponse(res, 500, null, "Internal server error");
  }
};

//! to save the data from the Razorpay webhook for prepaid payment events
const saveRazorpayOrderDetailsThroughWebhook = async (
  razorpayResponse,
  transactionId
) => {
  try {
    const {
      amount,
      amount_due,
      cod_fee,
      offers,
      amount_paid,
      customer_details: {
        email: razorpayEmail,
        contact,
        shipping_address: { name, line1, line2, city, state, zipcode, country },
      },
    } = razorpayResponse;

    const normalizedEmail = razorpayEmail?.toLowerCase(); // Normalize email

    // Find the existing order by transactionId
    const order = await Order.findOne({ transactionId });
    if (!order) {
      throw new Error("Order not found for the given transaction ID");
    }

    // Use the email from the order if it exists, otherwise use the one from Razorpay
    const email = order.email || normalizedEmail;
    if (!email) {
      throw new Error(
        "Email is required but missing in both order and Razorpay response"
      );
    }

    // Check if a user exists with the provided email
    let user = await User.findOne({ email });
    if (!user) {
      // Create a new user if not found
      user = new User({
        name,
        email: normalizedEmail,
        phone: contact,
        role: "customer",
      });
      await user.save();
    }
    // Update the order details
    order.user = user._id;
    if (!order.email) {
      order.email = normalizedEmail;
    }
    order.paymentMethod = "PREPAID";
    order.paymentStatus = "Completed";
    order.totalAmount = amount / 100;
    order.amountPaid = amount / 100;
    order.status = "Processing"; // Update status to Processing
    order.shippingAddress = {
      fullName: name,
      street: line1,
      locality: line2,
      city,
      state,
      zipCode: zipcode,
      country,
      landmark: razorpayResponse?.shipping_address?.landmark || "",
      phoneNumber: contact,
    };
    order.checkoutLeft = false; // Mark as not a checkout left order
    order.orderNotes = razorpayResponse?.notes?.order_instructions || null;
    await order.save();
    return order;
  } catch (error) {
    console.error("Error updating Razorpay order details:", error);
    throw new Error("Failed to update Razorpay order details");
  }
};

//! Razorpay webhook for prepaid payment events
const razorpayWebhook = async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  const shasum = crypto.createHmac("sha256", secret);
  shasum.update(JSON.stringify(req.body));
  const digest = shasum.digest("hex");

  if (digest !== req.headers["x-razorpay-signature"]) {
    return res.status(400).send("Invalid signature");
  }

  try {
    const event = req.body.event;
    if (event === "payment.captured") {
      const razorpayOrderId = req.body.payload.payment.entity.order_id;
      const paymentEntity = req.body.payload.payment.entity;
      const razorpayOrder = await razorpay.orders.fetch(razorpayOrderId);

      await saveRazorpayOrderDetailsThroughWebhook(
        razorpayOrder,
        razorpayOrderId
      );
      const updatedOrder = await Order.findOne({
        transactionId: razorpayOrderId,
      });
      const emailContent = generateOrderPlacedEmail({
        orderId: updatedOrder.transactionId,
        products: updatedOrder.products,
        totalAmount: updatedOrder.totalAmount,
        paymentStatus: updatedOrder.paymentStatus,
        paymentMethod: updatedOrder.paymentMethod,
      });
      sendEmail(
        updatedOrder?.email,
        "Your Order Has Been Placed!",
        emailContent
      );
      if (updatedOrder?.referal == "meta") {
        sendMetaPurchaseEvent(updatedOrder);
      }
    }
    res.json({ status: "ok" });
  } catch (err) {
    console.error("Webhook Error:", err);
    res.status(500).send("Internal Server Error");
  }
};

//! to resend the order confirmation email
const resendOrderMail = async (req, res) => {
  try {
    const { email, orderId } = req.body;

    const order = await Order.findOne({ transactionId: orderId, email });
    if (!order) {
      return createResponse(res, 404, null, "Order not found");
    }

    const emailContent = generateOrderPlacedEmail({
      orderId: order.transactionId,
      products: order.products,
      totalAmount: order.totalAmount,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
    });

    sendEmail(order.email, "Your Order Has Been Placed!", emailContent);

    return createResponse(
      res,
      200,
      null,
      "Order confirmation email sent successfully"
    );
  } catch (error) {
    console.error("Resend Order Mail Error:", error);
    return createResponse(
      res,
      500,
      null,
      "Failed to resend order confirmation email"
    );
  }
};

const sendAskMoreDetailsWhatsAppMessage = async (
  phoneNumber,
  transactionId
) => {
  try {
    const order = await Order.findOne({ transactionId });
    if (!order) {
      console.error("Order not found for transaction ID:", transactionId);
      return;
    }

    const { landmark, alternatePhoneNumber } = order.shippingAddress;
    const orderId = order._id;

    let messageBody = "";
    if (landmark && alternatePhoneNumber) {
      messageBody = "Please check your email timely.";
    } else if (landmark) {
      messageBody =
        "For a hassle-free delivery, please fill your Alternate Phone Number.";
    } else if (alternatePhoneNumber) {
      messageBody = "For a hassle-free delivery, please fill your Landmark.";
    } else {
      messageBody =
        "For a hassle-free delivery, please fill your Landmark and Alternate Phone Number.";
    }

    const buttonText =
      landmark && alternatePhoneNumber
        ? "Click the button below to see order details."
        : "Click the button below to fill the remaining details.";

    const response = await axios.post(
      `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: phoneNumber,
        type: "template",
        template: {
          name: "ask_info",
          language: {
            code: "en_US",
          },
          components: [
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: messageBody,
                },
                {
                  type: "text",
                  text: buttonText,
                },
              ],
            },
            {
              type: "button",
              sub_type: "url",
              index: 0,
              parameters: [
                {
                  type: "text",
                  text: `order-success/${orderId}`,
                },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("WhatsApp message sent successfully:", response.data);
  } catch (error) {
    console.error(
      "Failed to send WhatsApp message:",
      error.response?.data || error
    );
  }
};

const confirmOrderById = async (phone, transactionId) => {
  const order = await Order.findOne({
    transactionId: transactionId,
  });

  if (order) {
    order.whatsAppConfirmation = true;
    order.status = "Processing";
    await order.save();
    sendAskMoreDetailsWhatsAppMessage(phone, transactionId);
    console.log(`✅ Order ${order._id} confirmed`);
  } else {
    console.log(`No order found for phone number: ${normalizedPhoneNumber}`);
  }
};

const sendOrderCancelledWhatsAppMessage = async (phoneNumber) => {
  try {
    const response = await axios.post(
      `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: phoneNumber,
        type: "template",
        template: {
          name: "order_cancel",
          language: {
            code: "en_US",
          },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
      }
    );
    console.log(
      "WhatsApp cancellation message sent successfully:",
      response.data
    );
  } catch (error) {
    console.error(
      "Failed to send WhatsApp cancellation message:",
      error.response?.data || error
    );
  }
};

const cancelOrderById = async (phone, transactionId) => {
  const order = await Order.findOne({
    transactionId: transactionId,
  });

  if (order) {
    order.status = "Cancelled";
    order.whatsAppConfirmation = false;
    await order.save();
    sendOrderCancelledWhatsAppMessage(phone);
    console.log(`❌ Order ${order._id} cancelled`);
  }
};

module.exports = {
  createOrder,
  verifyPayment,
  resendOrderMail,
  createMagicOrder,
  createComboOrder,
  sendWhatsAppOrderConfirmation,
  confirmOrderById,
  cancelOrderById,
  razorpayWebhook,
};
