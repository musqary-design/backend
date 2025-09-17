const Product = require("../models/product");
const Combo = require("../models/combo");
const { createResponse } = require("../utility/responseUtil");
const { uploadFile } = require("../controllers/uploadController");

// Create a new combo
const createCombo = async (req, res) => {
  try {
    const {
      title,
      description,
      isPrepaidOnly = true,
      isActive,
      productId,
      comboPrice,
    } = req.body;

    // Parse JSON strings back to arrays when receiving FormData
    let parsedProductId, parsedComboPrice;
    
    try {
      parsedProductId = typeof productId === 'string' ? JSON.parse(productId) : productId;
      parsedComboPrice = typeof comboPrice === 'string' ? JSON.parse(comboPrice) : comboPrice;
    } catch (parseError) {
      return createResponse(
        res,
        400,
        null,
        "Invalid format for productId or comboPrice arrays."
      );
    }

    if (
      !Array.isArray(parsedProductId) ||
      !Array.isArray(parsedComboPrice) ||
      parsedProductId.length < 2 ||
      parsedComboPrice.length < 2
    ) {
      return createResponse(
        res,
        400,
        null,
        "A combo must have at least two products with their respective combo prices."
      );
    }

    // Handle file upload
    let originalFileUrl = null;
    let thumbnailFileUrl = null;
    
    if (req.file) {
      const uploadResult = await uploadFile(req.file);
      originalFileUrl = uploadResult.originalFileUrl;
      thumbnailFileUrl = uploadResult.thumbnailFileUrl;
    }

    const products = await Promise.all(
      parsedProductId.map((id) => Product.findById(id).lean())
    );

    if (products.includes(null)) {
      return createResponse(res, 404, null, "One or more products not found.");
    }

    const productsWithComboPrices = products.map((product, index) => ({
      productId: product._id,
      name: product.name,
      images: product.images,
      sizeVariations: product.sizeVariations,
      outOfStock: product.outOfStock,
      tags: product.tags,
      colorVariations: product.colorVariations,
      originalPrice: product.originalPrice,
      discountedPrice: product.discountedPrice,
      ratings: product.ratings,
      reviews: product.reviews,
      category: product.category,
      sku: product.sku,
      gender: product.gender,
      popularity: product.popularity,
      onSale: product.onSale,
      isSpecial: product.isSpecial,
      preeBook: product.preeBook,
      comboPrice: parseFloat(parsedComboPrice[index]),
    }));

    const totalPrice = productsWithComboPrices.reduce(
      (sum, product) => sum + product.comboPrice,
      0
    );

    const newCombo = await Combo.create({
      title,
      description,
      isPrepaidOnly: isPrepaidOnly === 'true' || isPrepaidOnly === true,
      isActive: isActive === 'true' || isActive === true,
      imageUrl: originalFileUrl,
      thumbnailUrl: thumbnailFileUrl,
      products: productsWithComboPrices,
      totalPrice,
    });

    return createResponse(res, 201, newCombo, "Combo created successfully!");
  } catch (error) {
    console.error("Error creating combo:", error);
    return createResponse(res, 500, null, error.message);
  }
};

// Update an existing combo
const updateCombo = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      isPrepaidOnly,
      isActive,
      productId,
      comboPrice,
    } = req.body;

    // Parse JSON strings back to arrays when receiving FormData
    let parsedProductId, parsedComboPrice;
    
    try {
      parsedProductId = typeof productId === 'string' ? JSON.parse(productId) : productId;
      parsedComboPrice = typeof comboPrice === 'string' ? JSON.parse(comboPrice) : comboPrice;
    } catch (parseError) {
      return createResponse(
        res,
        400,
        null,
        "Invalid format for productId or comboPrice arrays."
      );
    }

    if (
      !Array.isArray(parsedProductId) ||
      !Array.isArray(parsedComboPrice) ||
      parsedProductId.length < 2 ||
      parsedComboPrice.length < 2
    ) {
      return createResponse(
        res,
        400,
        null,
        "A combo must have at least two products with their respective combo prices."
      );
    }

    // Handle file upload
    let originalFileUrl = null;
    let thumbnailFileUrl = null;
    
    if (req.file) {
      const uploadResult = await uploadFile(req.file);
      originalFileUrl = uploadResult.originalFileUrl;
      thumbnailFileUrl = uploadResult.thumbnailFileUrl;
    }

    const products = await Promise.all(
      parsedProductId.map((id) => Product.findById(id).lean())
    );

    if (products.includes(null)) {
      return createResponse(res, 404, null, "One or more products not found.");
    }

    const productsWithComboPrices = products.map((product, index) => ({
      productId: product._id,
      name: product.name,
      images: product.images,
      sizeVariations: product.sizeVariations,
      outOfStock: product.outOfStock,
      tags: product.tags,
      colorVariations: product.colorVariations,
      originalPrice: product.originalPrice,
      discountedPrice: product.discountedPrice,
      ratings: product.ratings,
      reviews: product.reviews,
      category: product.category,
      sku: product.sku,
      gender: product.gender,
      popularity: product.popularity,
      onSale: product.onSale,
      isSpecial: product.isSpecial,
      preeBook: product.preeBook,
      comboPrice: parseFloat(parsedComboPrice[index]),
    }));

    const totalPrice = productsWithComboPrices.reduce(
      (sum, product) => sum + product.comboPrice,
      0
    );

    const updateData = {
      title,
      description,
      isPrepaidOnly: isPrepaidOnly === 'true' || isPrepaidOnly === true,
      isActive: isActive === 'true' || isActive === true,
      products: productsWithComboPrices,
      totalPrice,
    };

    // Only update image URLs if new file was uploaded
    if (originalFileUrl) {
      updateData.imageUrl = originalFileUrl;
    }
    if (thumbnailFileUrl) {
      updateData.thumbnailUrl = thumbnailFileUrl;
    }

    const updatedCombo = await Combo.findByIdAndUpdate(id, updateData, {
      new: true,
    });

    if (!updatedCombo) {
      return createResponse(res, 404, null, "Combo not found!");
    }

    return createResponse(
      res,
      200,
      updatedCombo,
      "Combo updated successfully!"
    );
  } catch (error) {
    console.error("Error updating combo:", error);
    return createResponse(res, 500, null, error.message);
  }
};

// Delete a combo
const deleteCombo = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedCombo = await Combo.findByIdAndDelete(id);

    if (!deletedCombo) {
      return createResponse(res, 404, null, "Combo not found!");
    }

    return createResponse(res, 200, null, "Combo deleted successfully!");
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

// Get all combos
const getAllCombos = async (req, res) => {
  try {
    const combos = await Combo.find({}).sort({ createdAt: -1 });

    return createResponse(res, 200, combos, "Combos fetched successfully!");
  } catch (error) {
    return createResponse(res, 500, null, error.message);
  }
};

const toggleStarredCombo = async (req, res) => {
  try {
    const { id } = req.params;

    const combo = await Combo.findById(id);

    if (!combo) {
      return createResponse(res, 404, null, "Combo not found!");
    }

    combo.isStarred = !combo.isStarred; // Toggle the isStarred field
    await combo.save();

    return createResponse(
      res,
      200,
      combo,
      `Combo ${combo.isStarred ? "starred" : "unstarred"} successfully!`
    );
  } catch (error) {
    console.error("Error toggling isStarred:", error);
    return createResponse(res, 500, null, error.message);
  }
};

module.exports = {
  createCombo,
  updateCombo,
  deleteCombo,
  getAllCombos,
  toggleStarredCombo,
};
