const AbandonedCart = require("../models/abandonedCart");
const { createResponse } = require("../utility/responseUtil");

// Create a new abandoned cart
const createAbandonedCart = async (req, res) => {
  try {
    const cartData = req.body;
    const abandonedCart = new AbandonedCart(cartData);
    await abandonedCart.save();
    return createResponse(
      res,
      201,
      abandonedCart,
      "Abandoned cart created successfully"
    );
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

// Get all abandoned carts
const getAbandonedCarts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1; // Default to page 1
    const limit = parseInt(req.query.limit) || 12; // Default to 12 items per page
    const skip = (page - 1) * limit;

    // Sort by createdAt in descending order (most recent first)
    const abandonedCarts = await AbandonedCart.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    const totalCarts = await AbandonedCart.countDocuments();

    if (!abandonedCarts.length) {
      return createResponse(res, 404, null, "No abandoned carts found");
    }

    const response = {
      data: abandonedCarts,
      currentPage: page,
      totalPages: Math.ceil(totalCarts / limit),
      totalItems: totalCarts,
    };

    return createResponse(
      res,
      200,
      response,
      "Abandoned carts fetched successfully"
    );
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

// Delete an abandoned cart by ID
const deleteAbandonedCart = async (req, res) => {
  try {
    const abandonedCart = await AbandonedCart.findByIdAndDelete(req.params.id);
    if (!abandonedCart) {
      return createResponse(res, 404, null, "Abandoned cart not found");
    }
    return createResponse(
      res,
      200,
      null,
      "Abandoned cart deleted successfully"
    );
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

module.exports = {
  createAbandonedCart,
  getAbandonedCarts,
  deleteAbandonedCart,
};
