const ReturnRefund = require("../models/returnRefund");
const Order = require("../models/order"); // Assuming you have an Order model
const User = require("../models/user"); // Assuming you have a User model
const { createResponse } = require("../utility/responseUtil");
const { sendEmail } = require("../utility/emailUtil"); // Assuming you have an email utility for sending emails
const generateReturnRefundConfirmationEmail = require("../templates/returnRefundTemplate");

// Create a new return or refund request
exports.createReturnRefund = async (req, res) => {
  try {
    const { orderId, name, message, type } = req.body;

    if (!orderId || !name || !message || !type) {
      return createResponse(res, 400, null, "All fields are required");
    }

    const order = await Order.findOne({ transactionId: orderId });
    if (!order) {
      return createResponse(res, 404, null, "Order not found");
    }

    const userData = await User.findById(order.user); // Assuming you have a user field in the order

    const newReturnRefund = await ReturnRefund.create({
      orderId,
      name,
      message,
      type,
      order: order._id,
      status: "Pending",
      createdBy: userData,
    });

    // Send confirmation email to the user
    const emailContent = generateReturnRefundConfirmationEmail({
      name,
      type,
      orderId,
    });

    const email = order?.email; // Use the email from the order or user data

    await sendEmail(email, type + " Request Confirmation", emailContent);

    createResponse(
      res,
      201,
      newReturnRefund,
      "Return/Refund request created successfully"
    );
  } catch (err) {
    console.error(err);
    createResponse(res, 500, null, err.message);
  }
};

// Get a return or refund request by ID
exports.getReturnRefundById = async (req, res) => {
  try {
    const { id } = req.params;

    const returnRefund = await ReturnRefund.findById(id).populate(
      "createdBy",
      "name email"
    );

    if (!returnRefund) {
      return createResponse(res, 404, null, "Return/Refund request not found");
    }

    createResponse(
      res,
      200,
      returnRefund,
      "Return/Refund request retrieved successfully"
    );
  } catch (err) {
    createResponse(res, 500, null, err.message);
  }
};

// Get all return or refund requests with pagination
exports.getAllReturnRefunds = async (req, res) => {
  try {
    const { page = 1, limit = 12 } = req.query; // Default page = 1, limit = 12

    const returnRefunds = await ReturnRefund.find()
      .populate("createdBy", "name email")
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await ReturnRefund.countDocuments();

    createResponse(
      res,
      200,
      { returnRefunds, total, page: parseInt(page), limit: parseInt(limit) },
      "All return/refund requests retrieved successfully"
    );
  } catch (err) {
    createResponse(res, 500, null, err.message);
  }
};

// Update a return or refund request
exports.updateReturnRefund = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const updatedReturnRefund = await ReturnRefund.findByIdAndUpdate(
      id,
      updates,
      { new: true }
    );

    if (!updatedReturnRefund) {
      return createResponse(res, 404, null, "Return/Refund request not found");
    }

    createResponse(
      res,
      200,
      updatedReturnRefund,
      "Return/Refund request updated successfully"
    );
  } catch (err) {
    createResponse(res, 500, null, err.message);
  }
};

// Delete a return or refund request
exports.deleteReturnRefund = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedReturnRefund = await ReturnRefund.findByIdAndDelete(id);

    if (!deletedReturnRefund) {
      return createResponse(res, 404, null, "Return/Refund request not found");
    }

    createResponse(
      res,
      200,
      deletedReturnRefund,
      "Return/Refund request deleted successfully"
    );
  } catch (err) {
    createResponse(res, 500, null, err.message);
  }
};