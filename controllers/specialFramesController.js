const SpecialFrames = require("../models/specialFrames");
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

exports.createSpecialFrames = async (req, res) => {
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

    // Create a new special frames entry
    const data = {
      name: req.body.name,
      productUrl: req.body.productUrl || "#",
      imageUrl: originalFileUrl, // Use the original file URL
      thumbnailUrl: thumbnailFileUrl || originalFileUrl,
      isActive: req.body.isActive || true, // Default to true if not provided
      isVideo: isVideo, // Store whether the file is a video
    };

    const specialFrames = new SpecialFrames(data);
    await specialFrames.save();

    createResponse(res, 200, { specialFrames }, "SpecialFrames created successfully");
  } catch (error) {
    console.error("Error creating special frames:", error);
    createResponse(res, 500, null, "SpecialFrames creation failed");
  }
};

exports.getSpecialFrames = async (req, res) => {
  try {
    const specialFrames = await SpecialFrames.find({}).sort({ order: 1 });
    createResponse(res, 200, { specialFrames }, "SpecialFrames fetched successfully");
  } catch (error) {
    console.error("Error fetching SpecialFrames:", error);
    createResponse(res, 500, null, "SpecialFrames fetch failed");
  }
};

exports.getSpecialFramesById = async (req, res) => {
  try {
    const specialFrames = await SpecialFrames.findById(req.params.id);
    if (!specialFrames) {
      return createResponse(res, 404, null, "SpecialFrames not found");
    }
    createResponse(res, 200, { specialFrames }, "SpecialFrames fetched successfully");
  } catch (error) {
    console.error("Error fetching special frames:", error);
    createResponse(res, 500, null, "SpecialFrames fetch failed");
  }
};

exports.updateSpecialFrames = async (req, res) => {
  try {
    const specialFramesId = req.params.id;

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

    const specialFrames = await SpecialFrames.findByIdAndUpdate(specialFramesId, updateData, {
      new: true,
    });
    if (!specialFrames) {
      return createResponse(res, 404, null, "SpecialFrames not found");
    }

    createResponse(res, 200, { specialFrames }, "SpecialFrames updated successfully");
  } catch (error) {
    console.error("Error updating special frames:", error);
    createResponse(res, 500, null, "SpecialFrames update failed");
  }
};

exports.deleteSpecialFrames = async (req, res) => {
  try {
    const specialFramesId = req.params.id;
    const specialFrames = await SpecialFrames.findByIdAndDelete(specialFramesId);
    if (!specialFrames) {
      return createResponse(res, 404, null, "SpecialFrames not found");
    }
    createResponse(res, 200, null, "SpecialFrames deleted successfully");
  } catch (error) {
    console.error("Error deleting SpecialFrames:", error);
    createResponse(res, 500, null, "SpecialFrames deletion failed");
  }
};

exports.toggleSpecialFramesStatus = async (req, res) => {
  try {
    const specialFramesId = req.params.id;
    const specialFrames = await SpecialFrames.findById(specialFramesId);
    if (!specialFrames) {
      return createResponse(res, 404, null, "SpecialFrames not found");
    }

    specialFrames.isActive = !specialFrames.isActive;
    await specialFrames.save();

    createResponse(
      res,
      200,
      { specialFrames },
      "SpecialFrames status updated successfully"
    );
  } catch (error) {
    console.error("Error toggling SpecialFrames status:", error);
    createResponse(res, 500, null, "SpecialFrames status update failed");
  }
};

exports.updateSpecialFramesOrder = async (req, res) => {
  try {
    const { orderedSpecialFrames } = req.body; // Array of special frames with their new order

    if (!Array.isArray(orderedSpecialFrames)) {
      return createResponse(res, 400, null, "Invalid data format");
    }

    // Update the order for each special frame
    const updatePromises = orderedSpecialFrames.map((specialFrame) =>
      SpecialFrames.findByIdAndUpdate(specialFrame._id, { order: specialFrame.order })
    );

    await Promise.all(updatePromises);

    // Fetch the updated list of special frames sorted by order
    const updatedSpecialFrames = await SpecialFrames.find({}).sort({ order: 1 });
    createResponse(
      res,
      200,
      { specialFrames: updatedSpecialFrames },
      "SpecialFrames order updated successfully"
    );
  } catch (error) {
    console.error("Error updating SpecialFrames order:", error);
    createResponse(res, 500, null, "SpecialFrames order update failed");
  }
};

exports.generateThumbnailsForExistingSpecialFrames = async (req, res) => {
  try {
    const specialFrames = await SpecialFrames.find({ thumbnailUrl: { $exists: false } });

    if (specialFrames.length === 0) {
      return createResponse(
        res,
        200,
        null,
        "No SpecialFrames require thumbnail generation"
      );
    }

    for (const specialFrame of specialFrames) {
      try {
        const imageBuffer = await axios({
          url: specialFrame.imageUrl,
          method: "get",
          responseType: "arraybuffer",
        }).then((response) => response.data);

        const thumbnailBuffer = await sharp(imageBuffer)
          .resize(720, 720)
          .toBuffer();

        const thumbnailName = specialFrame.imageUrl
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

        // Update the SpecialFrames with the new thumbnail URL
        specialFrame.thumbnailUrl = thumbnailUrl;
        await SpecialFrames.findByIdAndUpdate(
          specialFrame._id,
          { thumbnailUrl },
          { new: true }
        );
      } catch (error) {
        console.error(`Failed to process image URL: ${specialFrame.imageUrl}`, error);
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
    console.error("Error generating thumbnails for existing SpecialFrames:", error);
    createResponse(
      res,
      500,
      null,
      "Failed to generate thumbnails for existing SpecialFrames"
    );
  }
};
