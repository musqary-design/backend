const Tag = require("../models/tags");
const { createResponse } = require("../utility/responseUtil");

const createTag = async (req, res) => {
  try {
    const { label, value } = req.body;
    const tag = await Tag.create({ label, value });
    return createResponse(res, 201,  tag, "Tag created successfully!");
  } catch (error) {
    return createResponse(res, 500,  null, error.message);
  }
};

const getTags = async (req, res) => {
  try {
    const tags = await Tag.find({}).sort({ createdAt: -1 });
    return createResponse(res, 200,  tags, "Tags fetched successfully!");
  } catch (error) {
    return createResponse(res, 500,  null, error.message);
  }
};

const updateTag = async (req, res) => {
  try {
    const { id } = req.params;
    const { label, value } = req.body;

    const tag = await Tag.findByIdAndUpdate(
      id,
      { label, value },
      { new: true }
    );

    if (!tag) {
      return createResponse(res, 404,  null, "Tag not found!");
    }

    return createResponse(res, 200,  tag, "Tag updated successfully!");
  } catch (error) {
    return createResponse(res, 500,  null, error.message);
  }
};

const deleteTag = async (req, res) => {
  try {
    const { id } = req.params;
    const tag = await Tag.findByIdAndDelete(id);

    if (!tag) {
      return createResponse(res, 404,  null, "Tag not found!");
    }

    return createResponse(res, 200,  null, "Tag deleted successfully!");
  } catch (error) {
    return createResponse(res, 500,  null, error.message);
  }
};

module.exports = {
  createTag,
  getTags,
  updateTag,
  deleteTag,
};
