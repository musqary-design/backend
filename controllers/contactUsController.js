const ContactUs = require("../models/contactUs");
const { createResponse } = require("../utility/responseUtil");

exports.createContactUs = async (req, res) => {
  try {
    const data = {
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone,
      message: req.body.message,
    };

    const contactUs = new ContactUs(data);
    await contactUs.save();

    createResponse(res, 200, { contactUs }, "Contact us query created successfully");
  } catch (error) {
    console.error("Error creating contact us query:", error);
    createResponse(res, 500, null, "Contact us query creation failed");
  }
};

exports.getContactUsQueries = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1; // Default to page 1
    const limit = parseInt(req.query.limit) || 10; // Default to 10 items per page
    const skip = (page - 1) * limit;

    const [contactUsQueries, total] = await Promise.all([
      ContactUs.find({})
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      ContactUs.countDocuments()
    ]);

    createResponse(res, 200, {
      contactUsQueries,
      pagination: {
        total,
        page,
        totalPages: Math.ceil(total / limit),
      }
    }, "Contact us queries fetched successfully");
  } catch (error) {
    console.error("Error fetching contact us queries:", error);
    createResponse(res, 500, null, "Failed to fetch contact us queries");
  }
};

exports.deleteContactUsQuery = async (req, res) => {
  try {
    const { id } = req.params;
    const query = await ContactUs.findByIdAndDelete(id);

    if (!query) {
      return createResponse(res, 404, null, "Contact us query not found");
    }

    createResponse(res, 200, null, "Contact us query deleted successfully");
  } catch (error) {
    console.error("Error deleting contact us query:", error);
    createResponse(res, 500, null, "Failed to delete contact us query");
  }
};