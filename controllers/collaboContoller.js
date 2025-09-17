const Collabo = require("../models/collabos");
const {
  uploadFile,
  uploadFileWithoutThumbnail,
} = require("../controllers/uploadController");
const { createResponse } = require("../utility/responseUtil");

exports.createCollabo = async (req, res) => {
  try {
    // Upload the file (image or video) to Cloudflare R2 and get the URL
    const uploadResult = req.file ? await uploadFileWithoutThumbnail(req.file) : null;
    const fileUrl = uploadResult ? uploadResult.originalFileUrl : null;

    const isVideo = req.file.mimetype.startsWith("video/");

    if (!fileUrl) {
      return createResponse(res, 400, null, "File upload failed");
    }

    const collaboData = {
      name: req.body.name,
      description: req.body.description || "No description provided",
      imageUrl: fileUrl,
      isActive: req.body.isActive || true,
      isVideo: isVideo,
      product: req.body.product, // <-- Add this line
    };

    const collabo = new Collabo(collaboData);
    await collabo.save();

    createResponse(res, 200, { collabo }, "Collaboration created successfully");
  } catch (error) {
    console.error("Error creating collaboration:", error);
    createResponse(res, 500, null, "Collaboration creation failed");
  }
};

exports.getCollabos = async (req, res) => {
  try {
    const collabos = await Collabo.find({})
      .sort({ order: 1 })
      .populate("product"); // <-- Add this
    createResponse(
      res,
      200,
      { collabos },
      "Collaboration fetched successfully"
    );
  } catch (error) {
    console.error("Error fetching collaborations:", error);
    createResponse(res, 500, null, "Collaboration fetch failed");
  }
};
exports.getCollaboById = async (req, res) => {
  try {
    const collabo = await Collabo.findById(req.params.id).populate("product"); // <-- Add this
    if (!collabo) {
      return createResponse(res, 404, null, "Collaboration not found");
    }
    createResponse(res, 200, { collabo }, "Collaboration fetched successfully");
  } catch (error) {
    console.error("Error fetching collaboration:", error);
    createResponse(res, 500, null, "Collaboration fetch failed");
  }
};

exports.updateCollabo = async (req, res) => {
  try {
    const collaboId = req.params.id;
    const updateData = {
      name: req.body.name,
      description: req.body.description || "No description provided",
      isActive: req.body.isActive || true,
      product: req.body.product, // <-- Add this line
    };

    // If a new file is uploaded, handle it based on its type
    if (req.file) {
      const isVideo = req.file.mimetype.startsWith("video/");
      let fileUrl;

      if (isVideo) {
        // Use singleUpload for videos and skip thumbnail generation
        const { originalFileUrl } = await uploadFileWithoutThumbnail(req.file);
        if (!originalFileUrl) {
          return createResponse(res, 400, null, "Video upload failed");
        }
        fileUrl = originalFileUrl;
      } else {
        // Handle images (with thumbnail generation)
        const { originalFileUrl } = await uploadFileWithoutThumbnail(req.file);
        if (!originalFileUrl) {
          return createResponse(res, 400, null, "Image upload failed");
        }
        fileUrl = originalFileUrl;
      }

      updateData.imageUrl = fileUrl; // Use the file URL for imageUrl
    }

    const collabo = await Collabo.findByIdAndUpdate(collaboId, updateData, {
      new: true,
    });
    if (!collabo) {
      return createResponse(res, 404, null, "Collaboration not found");
    }

    createResponse(res, 200, { collabo }, "Collaboration updated successfully");
  } catch (error) {
    console.error("Error updating collaboration:", error);
    createResponse(res, 500, null, "Collaboration update failed");
  }
};
exports.deleteCollabo = async (req, res) => {
  try {
    const collaboId = req.params.id;
    const collabo = await Collabo.findByIdAndDelete(collaboId);
    if (!collabo) {
      return createResponse(res, 404, null, "Collaboration not found");
    }
    createResponse(res, 200, null, "Collaboration deleted successfully");
  } catch (error) {
    console.error("Error deleting collaboration:", error);
    createResponse(res, 500, null, "Collaboration deletion failed");
  }
};
exports.toggleCollaboStatus = async (req, res) => {
  try {
    const collaboId = req.params.id;
    const collabo = await Collabo.findById(collaboId);
    if (!collabo) {
      return createResponse(res, 404, null, "Collaboration not found");
    }

    collabo.isActive = !collabo.isActive;
    await collabo.save();

    createResponse(
      res,
      200,
      { collabo },
      "Collaboration status updated successfully"
    );
  } catch (error) {
    console.error("Error toggling collaboration status:", error);
    createResponse(res, 500, null, "Collaboration status update failed");
  }
};
exports.updateCollaboOrder = async (req, res) => {
  try {
    const { orderedCollabos } = req.body; // Array of collabos with their new order

    if (!Array.isArray(orderedCollabos)) {
      return createResponse(res, 400, null, "Invalid data format");
    }

    // Update the order for each collabo
    const updatePromises = orderedCollabos.map((collabo) =>
      Collabo.findByIdAndUpdate(collabo._id, { order: collabo.order })
    );

    await Promise.all(updatePromises);

    // Fetch the updated list of collabos sorted by order
    const updatedCollabos = await Collabo.find({}).sort({ order: 1 });
    createResponse(
      res,
      200,
      { collabos: updatedCollabos },
      "Collaboration order updated successfully"
    );
  } catch (error) {
    console.error("Error updating collaboration order:", error);
    createResponse(res, 500, null, "Collaboration order update failed");
  }
};
