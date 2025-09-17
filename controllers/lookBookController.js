const LookBook = require("../models/lookbook");
const { uploadFile } = require("../controllers/uploadController");
const { createResponse } = require("../utility/responseUtil");
const axios = require("axios");
const sharp = require("sharp");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");

const s3 = new S3Client({
  region: "auto",
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

exports.createLookBook = async (req, res) => {
  try {
    // Upload the file (image or video) to Cloudflare R2 and get the URL
    const { originalFileUrl, thumbnailFileUrl } = req.file
      ? await uploadFile(req.file)
      : null;
    const isVideo = req.file.mimetype.startsWith("video/");
    // If the file is a video, we don't create a thumbnail
    if (isVideo) {
      return createResponse(res, 400, null, "Video upload failed");
    }

    if (!originalFileUrl) {
      return createResponse(res, 400, null, "File upload failed");
    }

    // Create a new collab entry
    const data = {
      name: req.body.name,
      productUrl: req.body.productUrl || "#",
      imageUrl: originalFileUrl, // Use the original file URL
      thumbnailUrl: thumbnailFileUrl || originalFileUrl,
      isActive: req.body.isActive || true, // Default to true if not provided
      isVideo: isVideo, // Store whether the file is a video
    };

    const lookBook = new LookBook(data);
    await lookBook.save();

    createResponse(res, 200, { lookBook }, "LookBook created successfully");
  } catch (error) {
    console.error("Error creating collaboration:", error);
    createResponse(res, 500, null, "LookBook creation failed");
  }
};

exports.getLookBook = async (req, res) => {
  try {
    const lookBooks = await LookBook.find({}).sort({ order: 1 });
    createResponse(res, 200, { lookBooks }, "LookBook fetched successfully");
  } catch (error) {
    console.error("Error fetching LookBook:", error);
    createResponse(res, 500, null, "LookBook fetch failed");
  }
};

exports.getLookBookById = async (req, res) => {
  try {
    const lookBooks = await LookBook.findById(req.params.id);
    if (!lookBooks) {
      return createResponse(res, 404, null, "LookBook not found");
    }
    createResponse(res, 200, { collabo }, "Collaboration fetched successfully");
  } catch (error) {
    console.error("Error fetching collaboration:", error);
    createResponse(res, 500, null, "Collaboration fetch failed");
  }
};

exports.updateLookBook = async (req, res) => {
  try {
    const lookBookId = req.params.id;

    // if the file is video then throw error that video cannot be uploaded
    if (req.file && req.file.mimetype.startsWith("video/")) {
      return createResponse(res, 400, null, "Video cannot be uploaded");
    }
    const updateData = {
      name: req.body.name,
      productUrl: req.body.productUrl || "#",
      isActive: req.body.isActive || true, // Default to true if not provided
    };

    // If a new image is uploaded, upload it and update the imageUrl
    if (req.file) {
      const { originalFileUrl, thumbnailFileUrl } = await uploadFile(req.file);

      if (!originalFileUrl) {
        return createResponse(res, 400, null, "Image upload failed");
      }
      updateData.imageUrl = originalFileUrl; // Use the original file URL
      updateData.thumbnailUrl = thumbnailFileUrl || originalFileUrl;
    }

    const lookBook = await LookBook.findByIdAndUpdate(lookBookId, updateData, {
      new: true,
    });
    if (!lookBook) {
      return createResponse(res, 404, null, "lookBook not found");
    }

    createResponse(res, 200, { lookBook }, "lookBook updated successfully");
  } catch (error) {
    console.error("Error updating lookBook:", error);
    createResponse(res, 500, null, "lookBook update failed");
  }
};

exports.deleteLookBook = async (req, res) => {
  try {
    const lookBookId = req.params.id;
    const lookbook = await LookBook.findByIdAndDelete(lookBookId);
    if (!lookbook) {
      return createResponse(res, 404, null, "LookBook not found");
    }
    createResponse(res, 200, null, "LookBook deleted successfully");
  } catch (error) {
    console.error("Error deleting LookBook:", error);
    createResponse(res, 500, null, "LookBook deletion failed");
  }
};
exports.toggleLookBookStatus = async (req, res) => {
  try {
    const lookBookId = req.params.id;
    const lookBook = await LookBook.findById(lookBookId);
    if (!lookBook) {
      return createResponse(res, 404, null, "Collaboration not found");
    }

    lookBook.isActive = !lookBook.isActive;
    await lookBook.save();

    createResponse(
      res,
      200,
      { lookBook },
      "LookBook status updated successfully"
    );
  } catch (error) {
    console.error("Error toggling LookBook status:", error);
    createResponse(res, 500, null, "LookBook status update failed");
  }
};
exports.updateLookBookOrder = async (req, res) => {
  try {
    const { orderedLookBooks } = req.body; // Array of collabos with their new order

    if (!Array.isArray(orderedLookBooks)) {
      return createResponse(res, 400, null, "Invalid data format");
    }

    // Update the order for each collabo
    const updatePromises = orderedLookBooks.map((lookBook) =>
      LookBook.findByIdAndUpdate(lookBook._id, { order: lookBook.order })
    );

    await Promise.all(updatePromises);

    // Fetch the updated list of collabos sorted by order
    const updatedLookBook = await LookBook.find({}).sort({ order: 1 });
    createResponse(
      res,
      200,
      { lookBooks: updatedLookBook },
      "LookBook order updated successfully"
    );
  } catch (error) {
    console.error("Error updating LookBook order:", error);
    createResponse(res, 500, null, "LookBook order update failed");
  }
};
exports.generateThumbnailsForExistingLookBooks = async (req, res) => {
  try {
    const lookBooks = await LookBook.find({ thumbnailUrl: { $exists: false } });

    if (lookBooks.length === 0) {
      return createResponse(
        res,
        200,
        null,
        "No LookBooks require thumbnail generation"
      );
    }

    for (const lookBook of lookBooks) {
      try {
        const imageBuffer = await axios({
          url: lookBook.imageUrl,
          method: "get",
          responseType: "arraybuffer",
        }).then((response) => response.data);

        const thumbnailBuffer = await sharp(imageBuffer)
          .resize(720, 720)
          .toBuffer();

        const thumbnailName = lookBook.imageUrl
          .split("/")
          .pop()
          .replace(/\.(\w+)$/, "_thumbnail.$1");
        const thumbnailParams = {
          Bucket: process.env.R2_BUCKET_NAME,
          Key: thumbnailName,
          Body: thumbnailBuffer,
          ContentType: "image/jpeg",
          ACL: "public-read",
        };

        await s3.send(new PutObjectCommand(thumbnailParams));
        const thumbnailUrl = `${process.env.R2_PUBLIC_ENDPOINT}${thumbnailName}`;

        // Update the LookBook with the new thumbnail URL
        lookBook.thumbnailUrl = thumbnailUrl;
        await LookBook.findByIdAndUpdate(
          lookBook._id,
          { thumbnailUrl },
          { new: true }
        );
      } catch (error) {
        console.error(`Failed to process image URL: ${lookBook.imageUrl}`, error);
        continue;
      }
    }

    createResponse(
      res,
      200,
      null,
      "Thumbnails generated and updated successfully"
    );
  } catch (error) {
    console.error("Error generating thumbnails for existing LookBooks:", error);
    createResponse(
      res,
      500,
      null,
      "Failed to generate thumbnails for existing LookBooks"
    );
  }
};
