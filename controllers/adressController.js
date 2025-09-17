const Address = require("../models/address");
const { createResponse } = require("../utility/responseUtil");

// Create a new address
const createAddress = async (req, res) => {
  try {
    const addressData = {
      ...req.body,
      user: req.user.id, // Add the authenticated user's ID
    };


    const address = new Address(addressData);
    await address.save();
    return createResponse(res, 201, address , "Address created successfully");
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

// Get all addresses
const getAddresses = async (req, res) => {
  try {
    const addresses = await Address.find({ user: req.user.id }); // Filter by user ID
    if (!addresses.length) {
      return createResponse(res, 404, null, "No addresses found");
    }
    return createResponse(res, 200, addresses, "Addresses fetched successfully");
  } catch (error) {
    console.error("Error fetching addresses:", error);
    return createResponse(res, 500, null, error.message);
  }
};

// Get a single address by ID
const getAddressById = async (req, res) => {
  try {
    const address = await Address.findById(req.params.id);
    if (!address) {
      return createResponse(res, 404, null, "Address not found");
    }
    return createResponse(res, 200, address, "Address fetched successfully");
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

// Update an address
const updateAddress = async (req, res) => {
  try {
    const address = await Address.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!address) {
      return createResponse(res, 404, null, "Address not found");
    }
    return createResponse(res, 200, address, "Address updated successfully");
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

// Delete an address
const deleteAddress = async (req, res) => {
  try {
    const address = await Address.findByIdAndDelete(req.params.id);
    if (!address) {
      return createResponse(res, 404, null, "Address not found");
    }
    return createResponse(res, 200, null, "Address deleted successfully");
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

module.exports = {
  createAddress,
  getAddresses,
  getAddressById,
  updateAddress,
  deleteAddress,
};