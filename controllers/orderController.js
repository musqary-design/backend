const Order = require("../models/order");
const Cart = require("../models/cart");
const Address = require("../models/address");
const { createResponse } = require("../utility/responseUtil");
const generateTrackingIdEmail = require("../templates/trackingIdTemplate");
const shippingTemplate = require("../templates/shippingTemplate");
const generateOrderDeliveredEmail = require("../templates/orderDeliveredTemplate");
const outForDelivery = require("../templates/outForDelivery");
const { sendEmail } = require("../utility/emailUtil");
const razorpay = require("../config/razorpay");
const generateOrderPlacedEmail = require("../templates/orderPlacedTemplate");
const User = require("../models/user");

// Create a new order
const createOrder = async (req, res) => {
  try {
    const userId = req.user.id;
    const { addressId, products, paymentMethod, orderNotes, coupon, referal } =
      req.body;
    const insta_handle = req.body.insta_handle || null;
    // 1. Validate required fields
    if (
      !addressId ||
      !Array.isArray(products) ||
      products.length === 0 ||
      !paymentMethod
    ) {
      return createResponse(
        res,
        400,
        null,
        "Missing or invalid fields: addressId, products, or paymentMethod"
      );
    }

    // 2. Validate address
    const address = await Address.findOne({ _id: addressId, user: userId });
    if (!address) {
      return createResponse(
        res,
        404,
        null,
        "Address not found or unauthorized"
      );
    }

    // 3. Validate products
    let totalAmount = 0;
    for (let item of products) {
      if (!item.price || !item.quantity || item.quantity < 1) {
        return createResponse(res, 400, null, "Invalid product item format");
      }
      totalAmount += item.price * item.quantity;
    }

    // 4. COD extra charge logic
    if (paymentMethod === "COD") {
      const totalProducts = products.reduce(
        (count, item) => count + item.quantity,
        0
      );
      if (totalProducts <= 2) totalAmount += 85;
      else if (totalProducts === 3) totalAmount += 100;
      else if (totalProducts === 4) totalAmount += 115;
      else if (totalProducts >= 5) totalAmount += 130;
    }

    // 5. Create order
    const newOrder = new Order({
      user: userId,
      products,
      totalAmount,
      paymentMethod,
      shippingAddress: {
        fullName: address?.name,
        locality: address?.locality,
        city: address?.city,
        street: address?.street,
        landmark: address?.landmark,
        alternatePhoneNumber: address?.alternate_phone_number,
        state: address?.state,
        zipCode: address?.zip_code,
        country: address?.country,
        phoneNumber: address?.phone_number,
      },
      orderNotes,
      coupon,
      insta_handle,
      referal,
    });

    // 6. Save to DB
    const savedOrder = await newOrder.save();

    // Remove the product from the cart
    if (paymentMethod === "COD") {
      const cart = await Cart.findOne({ user: userId });
      if (cart) {
        const updatedItems = cart.items.filter((item) => {
          return !products.some((product) => {
            return product.product.toString() === item.product._id.toString();
          });
        });

        cart.items = updatedItems;
        await cart.save();
      }
    }

    return createResponse(res, 201, savedOrder, "Order created successfully");
  } catch (error) {
    console.error("Create Order Error:", error);
    return createResponse(res, 500, null, "Internal server error");
  }
};

// Get an order by ID
const getOrder = async (req, res) => {
  try {
    const orderId = req.params.id;

    const order = await Order.findOne({ _id: orderId });
    if (!order) {
      return createResponse(res, 404, null, "Order not found or unauthorized");
    }

    return createResponse(res, 200, order, "Order retrieved successfully");
  } catch (error) {
    console.error(error);
    return createResponse(res, 500, null, "Internal server error");
  }
};

// get an order by id for admin

const getOrderAdmin = async (req, res) => {
  try {
    const orderId = req.params.id;

    const order = await Order.findOne({ _id: orderId }).populate(
      "user",
      "name email"
    );
    if (!order) {
      return createResponse(res, 404, null, "Order not found or unauthorized");
    }
    return createResponse(res, 200, order, "Order retrieved successfully");
  } catch (error) {
    console.error(error);
    return createResponse(res, 500, null, "Internal server error");
  }
};
// Update an order by ID
const updateOrder = async (req, res) => {
  try {
    const orderId = req.params.id;
    const updates = req.body;

    // Fetch the current order to check the previous status
    const currentOrder = await Order.findById(orderId);

    if (!currentOrder) {
      return createResponse(res, 404, null, "Order not found or unauthorized");
    }

    // Check if the status is being updated to "delivered"
    if (
      currentOrder.status.toLowerCase() !== "delivered" &&
      updates.status.toLowerCase() === "delivered"
    ) {
      // Generate the email content
      const emailContent = generateOrderDeliveredEmail();

      // Send the email
      await sendEmail(
        currentOrder.user.email,
        "Your Order Has Been Delivered",
        emailContent
      );
    }

    // Update the order
    const order = await Order.findOneAndUpdate({ _id: orderId }, updates, {
      new: true,
    });

    if (!order) {
      return createResponse(res, 404, null, "Order not found or unauthorized");
    }

    return createResponse(res, 200, order, "Order updated successfully");
  } catch (error) {
    console.error(error);
    return createResponse(res, 500, null, "Internal server error");
  }
};

// Delete an order by ID
const deleteOrder = async (req, res) => {
  try {
    const orderId = req.params.id;

    const order = await Order.findOneAndDelete({ _id: orderId });
    if (!order) {
      return createResponse(res, 404, null, "Order not found or unauthorized");
    }

    return createResponse(res, 200, null, "Order deleted successfully");
  } catch (error) {
    console.error(error);
    return createResponse(res, 500, null, "Internal server error");
  }
};

// get all orders for a user

const getAllOrders = async (req, res) => {
  try {
    const userId = req.user.id; // Authenticated user ID

    const orders = await Order.find({ user: userId });
    if (!orders || orders.length === 0) {
      return createResponse(res, 200, null, "No orders found for this user");
    }

    // sort the orders, give the latest order first
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return createResponse(res, 200, orders, "Orders retrieved successfully");
  } catch (error) {
    console.error(error);
    return createResponse(res, 500, null, "Internal server error");
  }
};

// get all orders for admin

const getAllOrdersAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const filterType = req.query.filterType || "all";

    let query = {
      checkoutLeft: { $ne: true },
    };

    // Pixel logic
    if (filterType === "oldPixel") {
      // ...existing pixel logic...
    } else if (filterType === "listed") {
      query.orderListed = true;
    } else if (filterType === "shipped") {
      query.orderShipped = true;
    } else if (filterType === "delivered") {
      query.orderDelivered = true;
    }
    // ...existing code...

    const orders = await Order.find(query)
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalOrders = await Order.countDocuments(query);

    if (!orders || orders.length === 0) {
      // ...existing code...
    }

    return createResponse(
      res,
      200,
      {
        orders,
        pagination: {
          totalOrders,
          currentPage: page,
          totalPages: Math.ceil(totalOrders / limit),
        },
      },
      "Orders retrieved successfully"
    );
  } catch (error) {
    console.error("Error in getAllOrdersAdmin:", error);
    return createResponse(res, 500, null, "Internal server error");
  }
};

const getFailedOrdersAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1; // Default to page 1
    const limit = parseInt(req.query.limit) || 10; // Default to 10 items per page
    const skip = (page - 1) * limit;

    // Only fetch orders where checkoutLeft is true
    const orders = await Order.find({ checkoutLeft: true })
      .populate("user", "name email") // Populate user details (name and email)
      .sort({ createdAt: -1 }) // Sort by createdAt in descending order
      .skip(skip)
      .limit(limit);

    const totalOrders = await Order.countDocuments({ checkoutLeft: true });

    if (!orders || orders.length === 0) {
      return createResponse(res, 200, null, "No failed orders found");
    }

    return createResponse(
      res,
      200,
      {
        orders,
        pagination: {
          totalOrders,
          currentPage: page,
          totalPages: Math.ceil(totalOrders / limit),
        },
      },
      "Failed orders retrieved successfully"
    );
  } catch (error) {
    console.error(error);
    return createResponse(res, 500, null, "Internal server error");
  }
};

const sendTrackingId = async (req, res) => {
  try {
    const { trackingId, deliveryServiceName, deliveryServiceUrl, email, name } =
      req.body;
    const orderId = req.params.id;

    const order = await Order.findOneAndUpdate(
      { _id: orderId },
      {
        trackingId,
        deliveryServiceName,
        deliveryServiceUrl,
        status: "Shipped",
      },

      { new: true }
    );

    const emailContent = generateTrackingIdEmail(
      name,
      trackingId,
      deliveryServiceName,
      deliveryServiceUrl
    );

    // Send email
    await sendEmail(email, "Your Order Tracking Information", emailContent);

    if (!order) {
      return createResponse(res, 404, null, "Order not found or unauthorized");
    }

    return createResponse(res, 200, order, "Tracking ID sent successfully");
  } catch (error) {
    console.error(error);
    return createResponse(res, 500, null, "Internal server error");
  }
};
const sendShippingEmail = async (req, res) => {
  try {
    const orderId = req.params.id;
    const order = await Order.findOne({ _id: orderId });
    if (!order) {
      return createResponse(res, 404, null, "Order not found or unauthorized");
    }

    const email = order.email;
    const name = order.shippingAddress?.fullName || "Customer";
    const products = order.products || [];

    // Generate email content with products
    const emailContent = shippingTemplate(name, products);

    // Send the email
    sendEmail(email, "Your Order Has Been Shipped", emailContent);

    // Update order status
    order.status = "Shipped";
    await order.save();

    const updatedOrder = await Order.findOne({ _id: orderId }).populate(
      "user",
      "name email"
    );

    return createResponse(
      res,
      200,
      updatedOrder,
      "Shipping email sent successfully"
    );
  } catch (error) {
    console.error("Error sending shipping email:", error);
    return createResponse(res, 500, null, "Internal server error");
  }
};

const sendOutForDeliveryEmail = async (req, res) => {
  try {
    const orderId = req.params.id;
    const order = await Order.findOne({ _id: orderId });
    if (!order) {
      return createResponse(res, 404, null, "Order not found or unauthorized");
    }
    const email = order.email;
    const name = order.shippingAddress?.fullName || "Customer";
    const products = order.products || [];
    // Generate email content with products
    const emailContent = outForDelivery(name, products);
    // Send the email
    sendEmail(email, "Your Order is Out for Delivery", emailContent);
    // Update order status
    order.status = "Out for Delivery";
    await order.save();
    const updatedOrder = await Order.findOne({ _id: orderId }).populate(
      "user",
      "name email"
    );
    return createResponse(
      res,
      200,
      updatedOrder,
      "Out for delivery email sent successfully"
    );
  } catch (error) {
    console.error("Error sending out for delivery email:", error);
    return createResponse(res, 500, null, "Internal server error");
  }
};
const sendOrderDeliveredEmail = async (req, res) => {
  try {
    const orderId = req.params.id;
    const order = await Order.findOne({ _id: orderId });
    if (!order) {
      return createResponse(res, 404, null, "Order not found or unauthorized");
    }
    const email = order.email;
    const name = order.shippingAddress?.fullName || "Customer";
    const products = order.products || [];
    // Generate email content with products
    const emailContent = generateOrderDeliveredEmail(name, products);
    // Send the email
    sendEmail(email, "Your Order Has Been Delivered", emailContent);
    // Update order status
    order.status = "Delivered";
    order.deliveredAt = new Date();
    await order.save();
    const updatedOrder = await Order.findOne({ _id: orderId }).populate(
      "user",
      "name email"
    );
    return createResponse(
      res,
      200,
      updatedOrder,
      "Order delivered email sent successfully"
    );
  } catch (error) {
    console.error("Error sending order delivered email:", error);
    return createResponse(res, 500, null, "Internal server error");
  }
};

const getOrderDetialRazorPay = async (req, res) => {
  try {
    const orderId = req.params.id;
    const razorpayOrder = await razorpay.orders.fetch(orderId);
    if (!razorpayOrder) {
      return createResponse(res, 404, null, "Order not found");
    }
    return createResponse(
      res,
      200,
      razorpayOrder,
      "Order retrieved successfully"
    );
  } catch (error) {
    console.error(error);
    return createResponse(res, 500, null, "Internal server error");
  }
};

const saveRazorpayOrderDetails = async (razorpayResponse, transactionId) => {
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

    // Find the existing order by transactionId
    const order = await Order.findOne({ transactionId });
    if (!order) {
      throw new Error("Order not found for the given transaction ID");
    }

    // Use the email from the order if it exists, otherwise use the one from Razorpay
    const email = order.email || razorpayEmail;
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
        email,
        phone: contact,
        role: "customer",
      });
      await user.save();
    }

    // Determine the payment method
    const paymentMethod = amount_paid != 0 ? "PREPAID" : "COD";

    // Update the order details
    order.user = user._id;
    if (!order.email) {
      order.email = email;
    }
    order.totalAmount =
      paymentMethod === "PREPAID" ? amount / 100 : (amount_due + cod_fee) / 100;
    order.paymentStatus = amount_paid != 0 ? "Completed" : "Pending";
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
    order.amountPaid = amount_paid / 100;
    order.orderNotes = razorpayResponse?.notes?.order_instructions || null;
    await order.save();
    return order;
  } catch (error) {
    console.error("Error updating Razorpay order details:", error);
    throw new Error("Failed to update Razorpay order details");
  }
};
const saveRazorpayDetails = async (req, res) => {
  try {
    const { orderId } = req.params; // Get the Razorpay order ID from the request parameters
    // Fetch the Razorpay order details
    const razorpayOrder = await razorpay.orders.fetch(orderId);
    if (!razorpayOrder) {
      return createResponse(res, 404, null, "Razorpay order not found");
    }

    // Save the Razorpay order details using the saveRazorpayOrderDetails function
    const savedOrder = await saveRazorpayOrderDetails(razorpayOrder, orderId);

    const updatedOrder = await Order.findOne({ transactionId: orderId });
    const emailContent = generateOrderPlacedEmail({
      orderId: updatedOrder.transactionId,
      products: updatedOrder.products,
      totalAmount: updatedOrder.totalAmount,
      paymentStatus: updatedOrder.paymentStatus,
      paymentMethod: updatedOrder.paymentMethod,
    });
    sendEmail(updatedOrder?.email, "Your Order Has Been Placed!", emailContent);
    return createResponse(
      res,
      200,
      savedOrder,
      "Razorpay order details saved successfully"
    );
  } catch (error) {
    console.error("Error saving Razorpay order details:", error);
    return createResponse(
      res,
      500,
      null,
      "Failed to save Razorpay order details"
    );
  }
};

const updateOrderAdditionalDetails = async (req, res) => {
  try {
    const { id: orderId } = req.params; // Extract order ID from request parameters
    const { landmark, alternatePhoneNumber, insta_handle } = req.body; // Extract updated details from request body

    // Validate input
    if (!landmark && !alternatePhoneNumber && !insta_handle) {
      return createResponse(
        res,
        400,
        null,
        "Please provide at least one field to update: landmark or alternatePhoneNumber"
      );
    }

    // Find the order by ID
    const order = await Order.findById(orderId);
    if (!order) {
      return createResponse(res, 404, null, "Order not found");
    }

    // Update the fields if provided
    if (landmark) {
      order.shippingAddress.landmark = landmark;
    }
    if (alternatePhoneNumber) {
      order.shippingAddress.alternatePhoneNumber = alternatePhoneNumber;
    }
    if (insta_handle) {
      order.insta_handle = insta_handle;
    }

    // Save the updated order
    await order.save();

    return createResponse(
      res,
      200,
      order,
      "Order details updated successfully"
    );
  } catch (error) {
    console.error("Error updating order details:", error);
    return createResponse(res, 500, null, "Internal server error");
  }
};

// search orders by userId, email, phoneNumber, or order_id
const getOrdersByUser = async (req, res) => {
  try {
    const { userId, email, phoneNumber, order_id, name, filterType } = req.query;

    if (!userId && !email && !phoneNumber && !order_id && !name) {
      return createResponse(
        res,
        400,
        null,
        "Please provide userId, email, phoneNumber, order_id, or name."
      );
    }

    const query = {
      checkoutLeft: { $ne: true }, // Exclude checkout left orders
    };

    // Build search criteria
    if (userId) query.user = userId;
    if (email) query.email = email;
    if (phoneNumber) {
      // Match both with and without +91
      query["shippingAddress.phoneNumber"] = {
        $in: [phoneNumber, `+91${phoneNumber.replace(/^(\+91)?/, "")}`],
      };
    }
    if (order_id) query.transactionId = order_id;
    if (name) {
      // Use regex for case-insensitive partial matching of names
      query["shippingAddress.fullName"] = { $regex: name, $options: "i" };
    }

    // Apply filter based on filterType
    if (filterType === "listed") {
      query.orderListed = true;
    } else if (filterType === "shipped") {
      query.orderShipped = true;
    } else if (filterType === "delivered") {
      query.orderDelivered = true;
    } else if (filterType === "newPixel") {
      // Add your pixel logic here if needed
      query.createdAt = { $gte: new Date("2024-01-01") }; // Example
    } else if (filterType === "oldPixel") {
      // Add your pixel logic here if needed
      query.createdAt = { $lt: new Date("2024-01-01") }; // Example
    }
    // If filterType is "all" or not provided, no additional filter is applied

    const orders = await Order.find(query)
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(20); // Limit the results to a maximum of 10 orders

    return createResponse(
      res,
      200,
      orders,
      orders.length
        ? "Orders fetched successfully!"
        : "No orders found for the given criteria."
    );
  } catch (error) {
    console.error(error);
    return createResponse(res, 500, null, error.message);
  }
};

const downloadUserEmails = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    if (!startDate || !endDate) {
      return createResponse(res, 400, null, "Please provide startDate and endDate in query params.");
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    // Find orders with checkoutLeft: false and createdAt between start and end dates
    const orders = await Order.find({
      checkoutLeft: false,
      createdAt: { $gte: start, $lte: end },
      email: { $exists: true, $ne: null }
    }).select("email shippingAddress");

    // Extract unique user data based on email
    const uniqueUsers = new Map();
    
    orders.forEach(order => {
      if (order.email && !uniqueUsers.has(order.email)) {
        uniqueUsers.set(order.email, {
          email: order.email,
          name: order.shippingAddress?.fullName || '',
          phoneNumber: order.shippingAddress?.phoneNumber || '',
          pinCode: order.shippingAddress?.zipCode || ''
        });
      }
    });

    // Convert map to array of user data
    const userData = Array.from(uniqueUsers.values());

    // Prepare CSV content with headers
    const csvHeaders = "email,name,phoneNumber,pinCode\n";
    const csvRows = userData.map(user => 
      `"${user.email}","${user.name}","${user.phoneNumber}","${user.pinCode}"`
    ).join("\n");
    const csvContent = csvHeaders + csvRows;

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=user_data.csv");
    return res.status(200).send(csvContent);
  } catch (error) {
    console.error("Error downloading user data:", error);
    return createResponse(res, 500, null, "Internal server error");
  }
};
const toggleOrderFlag = async (req, res) => {
  try {
    const { id } = req.params;
    const { flag } = req.body; // flag: "orderListed", "orderShipped", "orderDelivered"
    
    if (!["orderListed", "orderShipped", "orderDelivered"].includes(flag)) {
      return createResponse(res, 400, null, "Invalid flag type");
    }
    
    const order = await Order.findById(id);
    if (!order) {
      return createResponse(res, 404, null, "Order not found");
    }
    
    // Toggle the specified flag
    const newFlagValue = !order[flag];
    order[flag] = newFlagValue;
    
    // If the flag is being set to true, set the other two flags to false
    if (newFlagValue) {
      const allFlags = ["orderListed", "orderShipped", "orderDelivered"];
      allFlags.forEach(otherFlag => {
        if (otherFlag !== flag) {
          order[otherFlag] = false;
        }
      });
    }
    
    await order.save();
    return createResponse(res, 200, order, `${flag} toggled successfully`);
  } catch (error) {
    console.error("Error toggling order flag:", error);
    return createResponse(res, 500, null, "Internal server error");
  }
};
module.exports = {
  createOrder,
  getOrder,
  updateOrder,
  deleteOrder,
  getAllOrders,
  getAllOrdersAdmin,
  getOrderAdmin,
  sendTrackingId,
  getFailedOrdersAdmin,
  getOrderDetialRazorPay,
  saveRazorpayDetails,
  updateOrderAdditionalDetails,
  sendShippingEmail,
  sendOutForDeliveryEmail,
  sendOrderDeliveredEmail,
  getOrdersByUser,
  downloadUserEmails,
  toggleOrderFlag,
};
