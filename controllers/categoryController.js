const Category = require("../models/category");
const { createResponse } = require("../utility/responseUtil");

const createCategory = async (req, res) => {
  try {
    const { label, value, description } = req.body;
    const category = await Category.create({ label, value, description });
    return createResponse(
      res,
      201,
      category,
      "Category created successfully!"
    );
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

const getCategory = async (req, res) => {
  try {
    const categories = await Category.find({}).sort({ createdAt: -1 });
    return createResponse(
      res,
      200,
      categories,
      "Tags fetched successfully!"
    );
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { label, value, description } = req.body;

    const category = await Category.findByIdAndUpdate(
      id,
      { label, value, description },
      { new: true }
    );

    if (!category) {
      return createResponse(res, 404,  null, "Category not found!");
    }

    return createResponse(
      res,
      200,
      category,
      "Category updated successfully!"
    );
  } catch (error) {
    return createResponse(res, 500,  null, error.message);
  }
};

const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findByIdAndDelete(id);

    if (!category) {
      return createResponse(res, 404,  null, "Category not found!");
    }

    return createResponse(
      res,
      200,
      null,
      "Category deleted successfully!"
    );
  } catch (error) {
    return createResponse(res, 500,  null, error.message);
  }
};

module.exports = {
  createCategory,
  getCategory,
  updateCategory,
  deleteCategory,
};
