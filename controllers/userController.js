const User = require("../models/user");
const Order = require("../models/order");
const { createResponse } = require("../utility/responseUtil");
const XLSX = require("xlsx");
const { parse } = require("json2csv"); // Import json2csv for CSV conversion

const getUserDetailById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return createResponse(res, 404, null, "User not found!");
    }
    return createResponse(res, 200, user, "User detail fetched successfully!");
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query; // Default to page 1 and limit 10
    const skip = (page - 1) * limit;

    const users = await User.find({}, "name email createdAt") // Select only name, email, and createdAt
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 }); // Sort by registration date (newest first)

    const totalUsers = await User.countDocuments(); // Get total number of users
    const totalPages = Math.ceil(totalUsers / limit);

    return createResponse(
      res,
      200,
      {
        users,
        totalUsers,
        totalPages,
        currentPage: parseInt(page),
      },
      "Users fetched successfully!"
    );
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};
const getOrdersByUser = async (req, res) => {
  try {
    const { userId, email, phoneNumber, order_id } = req.query;

    if (!userId && !email && !phoneNumber && !order_id) {
      return createResponse(
        res,
        400,
        null,
        "Please provide userId, email, phoneNumber, or order_id."
      );
    }

    const query = {};
    if (userId) query.user = userId;
    if (email) query.email = email;
    if (phoneNumber) {
      // Match both with and without +91
      query["shippingAddress.phoneNumber"] = {
        $in: [phoneNumber, `+91${phoneNumber.replace(/^(\+91)?/, "")}`],
      };
    }
    if (order_id) query._id = order_id;

    const orders = await Order.find(query).sort({ createdAt: -1 });

    return createResponse(
      res,
      200,
      orders,
      orders.length
        ? "Orders fetched successfully!"
        : "No orders found for the given criteria."
    );
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

const getAllUserEmailsInXLSX = async (req, res) => {
  try {
    // Get all orders with required fields
    const orders = await Order.find(
      {},
      "email shippingAddress.fullName shippingAddress.phoneNumber"
    );

    if (!orders.length) {
      return createResponse(res, 404, null, "No orders found!");
    }

    // Filter orders with both email and phone number
    const filteredOrders = orders.filter(
      (order) => order.email && order.shippingAddress?.phoneNumber
    );

    // Create a Map to ensure unique emails (case-insensitive)
    const uniqueEmailsMap = new Map();
    filteredOrders.forEach((order) => {
      const email = order.email.toLowerCase();
      if (!uniqueEmailsMap.has(email)) {
        uniqueEmailsMap.set(email, {
          email: order.email, // Preserve original case
        });
      }
    });

    const uniqueEmails = Array.from(uniqueEmailsMap.values());

    if (!uniqueEmails.length) {
      return createResponse(res, 404, null, "No valid emails found!");
    }

    // Create Excel workbook and worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(uniqueEmails);
    XLSX.utils.book_append_sheet(workbook, worksheet, "Emails");

    // Write to buffer
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    // Send response with XLSX file
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", "attachment; filename=emails.xlsx");

    return res.status(200).send(buffer);
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

const getAllOrderDetails = async (req, res) => {
  try {
    // Fetch all orders
    const orders = await Order.find(
      {},
      "email shippingAddress.fullName shippingAddress.phoneNumber"
    );

    if (!orders.length) {
      return createResponse(res, 404, null, "No orders found!");
    }

    // Filter orders to include only those with both email and phone number
    const filteredOrders = orders.filter(
      (order) => order.email && order.shippingAddress?.phoneNumber
    );

    // Create a map to ensure unique phone numbers
    const uniqueOrdersMap = new Map();
    filteredOrders.forEach((order) => {
      const phoneNumber = order.shippingAddress.phoneNumber;
      if (!uniqueOrdersMap.has(phoneNumber)) {
        const emailPrefix = order.email.split("@")[0]; // Extract prefix from email
        const fullName = order.shippingAddress.fullName
          ? order.shippingAddress.fullName + " DUsers"
          : `${emailPrefix} DUsers`;

        uniqueOrdersMap.set(phoneNumber, {
          fullName,
          email: order.email,
          phoneNumber,
        });
      }
    });

    // Convert the unique orders map to an array
    const uniqueOrders = Array.from(uniqueOrdersMap.values());

    if (!uniqueOrders.length) {
      return createResponse(res, 404, null, "No valid orders found!");
    }

    // Generate vCard content
    // Generate vCard content (strict format)
    let vcfContent = "";
    uniqueOrders.forEach((order) => {
      vcfContent += `BEGIN:VCARD\r\n`;
      vcfContent += `VERSION:3.0\r\n`;
      vcfContent += `FN:${order.fullName}\r\n`;
      vcfContent += `EMAIL:${order.email}\r\n`;
      vcfContent += `TEL;TYPE=CELL:${order.phoneNumber}\r\n`;
      vcfContent += `END:VCARD\r\n`;
    });

    // Set response headers for VCF file download
    res.setHeader("Content-Type", "text/vcard");
    res.setHeader("Content-Disposition", "attachment; filename=orders.vcf");

    return res.status(200).send(vcfContent);
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};
const getPrepaidUserEmailsInXLSX = async (req, res) => {
  try {
    // Find orders with paymentMethod PREPAID or RAZORPAY and a valid email
    const orders = await Order.find(
      {
        paymentMethod: { $in: ["PREPAID", "RAZORPAY"] },
        email: { $exists: true, $ne: "" },
      },
      "email"
    );

    if (!orders.length) {
      return createResponse(res, 404, null, "No prepaid/razorpay orders found!");
    }

    // Unique emails (case-insensitive)
    const uniqueEmailsMap = new Map();
    orders.forEach((order) => {
      const email = order.email.toLowerCase();
      if (!uniqueEmailsMap.has(email)) {
        uniqueEmailsMap.set(email, { email: order.email });
      }
    });
    const uniqueEmails = Array.from(uniqueEmailsMap.values());

    // Create Excel workbook and worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(uniqueEmails);
    XLSX.utils.book_append_sheet(workbook, worksheet, "PrepaidEmails");

    // Write to buffer
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    // Send response with XLSX file
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=prepaid_user_emails.xlsx"
    );

    return res.status(200).send(buffer);
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

module.exports = {
  getUserDetailById,
  getAllUsers,
  getOrdersByUser,
  getAllUserEmailsInXLSX,
  getAllOrderDetails,
  getPrepaidUserEmailsInXLSX,
};
