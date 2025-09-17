const PaymentQuery = require("../models/paymentQuery");
const { uploadFile } = require("../controllers/uploadController");
const { createResponse } = require("../utility/responseUtil");

// Create a new payment query
exports.createPaymentQuery = async (req, res) => {
  try {
    const attachmentUrl = req.file ? (await uploadFile(req.file)).originalFileUrl : null;

    if (!attachmentUrl) {
      return createResponse(res, 400, null, "Attachment upload failed");
    }

    const data = {
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone,
      message: req.body.message,
      attachment: attachmentUrl,
    };

    const paymentQuery = new PaymentQuery(data);
    await paymentQuery.save();

    createResponse(res, 200, { paymentQuery }, "Payment query created successfully");
  } catch (error) {
    console.error("Error creating payment query:", error);
    createResponse(res, 500, null, "Payment query creation failed");
  }
};

// Get paginated payment queries
exports.getPaymentQueries = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const skip = (page - 1) * limit;

    const [paymentQueries, total] = await Promise.all([
      PaymentQuery.find({})
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      PaymentQuery.countDocuments()
    ]);

    createResponse(res, 200, {
      paymentQueries,
      pagination: {
        total,
        page,
        totalPages: Math.ceil(total / limit),
      }
    }, "Payment queries fetched successfully");
  } catch (error) {
    console.error("Error fetching payment queries:", error);
    createResponse(res, 500, null, "Failed to fetch payment queries");
  }
};

// Delete a payment query
exports.deletePaymentQuery = async (req, res) => {
  try {
    const { id } = req.params;
    const query = await PaymentQuery.findByIdAndDelete(id);

    if (!query) {
      return createResponse(res, 404, null, "Payment query not found");
    }

    createResponse(res, 200, null, "Payment query deleted successfully");
  } catch (error) {
    console.error("Error deleting payment query:", error);
    createResponse(res, 500, null, "Failed to delete payment query");
  }
};
