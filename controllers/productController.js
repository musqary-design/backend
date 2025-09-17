const Product = require("../models/product");
const {
  uploadFile,
  deleteFromCloudflareR2,
} = require("../controllers/uploadController");
const { createResponse } = require("../utility/responseUtil");
const Image = require("../models/image");
const Analytics = require("../models/analytics");
const sanitizeHtml = require("sanitize-html");
const axios = require("axios");
const sharp = require("sharp");
const {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");

exports.createProduct = async (req, res) => {
  try {
    // Upload images and thumbnails to Cloudflare R2 and get their URLs in a single Promise.all
    const imageUrls =
      req.files && req.files.length > 0
        ? await Promise.all(
            req.files.map(async (file) => {
              const { originalFileUrl, thumbnailFileUrl } = await uploadFile(
                file
              ); // Upload both original and thumbnail
              await Image.create({
                url: originalFileUrl,
                thumbnailUrl: thumbnailFileUrl,
              }); // Save both URLs in Image collection
              return { originalFileUrl, thumbnailFileUrl };
            })
          )
        : [];

    // Separate original images and thumbnails
    const images = imageUrls.map((img) => img.originalFileUrl);
    const thumbnails = imageUrls.map((img) => img.thumbnailFileUrl);

    // Parse and validate sizeVariations
    const sizeVariations = req.body.sizeVariations
      ? JSON.parse(req.body.sizeVariations).map((variation) => ({
          size: variation.size,
          stock: variation.stock,
        }))
      : [];

    // Parse and validate colorVariations
    const colorVariations = req.body.colorVariations
      ? JSON.parse(req.body.colorVariations).map((variation) => ({
          color: variation.color,
          image: variation.image,
          stock: variation.stock,
        }))
      : [];

    // Sanitize HTML inputs to prevent XSS attacks
    const sanitizedDescription = req.body.description
      ? sanitizeHtml(req.body.description)
      : null;
    const sanitizedCareGuide = req.body.careGuide
      ? sanitizeHtml(req.body.careGuide)
      : null;
    const sanitizedShortDescription = req.body.shortDescription
      ? sanitizeHtml(req.body.shortDescription)
      : null;
    const sanitizedCoreFeatures = req.body.coreFeatures
      ? sanitizeHtml(req.body.coreFeatures)
      : null;

    // Create a new product
    const productData = {
      name: req.body.name,
      images,
      thumbnails, // Include thumbnails
      sizeVariations,
      outOfStock: req.body.outOfStock || false,
      tags: req.body.tags ? req.body.tags.split(",") : [],
      colorVariations,
      originalPrice: req.body.originalPrice,
      discountedPrice: req.body.discountedPrice || null,
      category: req.body.category ? req.body.category.split(",") : [],
      sku: req.body.sku || null,
      gender: req.body.gender || null,
      popularity: req.body.popularity || 0,
      careGuide: req.body.careGuide || null,
      unlist: req.body.unlist || false,
      onSale: req.body.onSale || false,
      coreFeatures: sanitizedCoreFeatures || null,
      description: sanitizedDescription || null,
      careGuide: sanitizedCareGuide || null,
      shortDescription: sanitizedShortDescription || null,
    };

    const product = new Product(productData);
    await product.save();

    // Update the Image collection to track usage
    await Promise.all(
      images.map((fileUrl) =>
        Image.findOneAndUpdate(
          { url: fileUrl },
          { url: fileUrl, $addToSet: { usedInProducts: product._id } },
          { upsert: true, new: true }
        )
      )
    );

    // Update analytics
    await Analytics.findOneAndUpdate(
      {},
      { $inc: { totalProducts: 1, totalImages: images.length } },
      { upsert: true, new: true }
    );

    createResponse(res, 200, { product }, "Product created successfully");
  } catch (error) {
    console.error("Error creating product:", error);
    createResponse(res, 500, null, "Product creation failed");
  }
};
// Duplicate a product
exports.duplicateProduct = async (req, res) => {
  try {
    const { _id } = req.body;
    const product = await Product.findById(_id);
    if (!product) {
      return createResponse(res, 404, null, "Product not found");
    }

    // Generate a new name with proper numbering
    const baseName = product.name.replace(/\(-Copy( \d+)?\)$/, ""); // Remove any existing "-Copy" suffix
    const existingCopies = await Product.find({
      name: { $regex: `^${baseName}\\(-Copy( \\d+)?\\)$` },
    });

    let copyNumber = 1;
    if (existingCopies.length > 0) {
      const copyNumbers = existingCopies.map((p) => {
        const match = p.name.match(/\(-Copy( (\d+))?\)$/);
        return match && match[2] ? parseInt(match[2], 10) : 1;
      });
      copyNumber = Math.max(...copyNumbers) + 1;
    }

    const newName = `${baseName}(-Copy ${copyNumber})`;

    // Prepare duplicated product data, excluding reviews, ratings, averageRating, popularity
    const duplicatedProductData = {
      ...product.toObject(),
      _id: undefined, // Remove the original _id
      sku: `${product.sku}(-Copy ${copyNumber})`, // Modify SKU to indicate duplication
      name: newName, // Use the new name
      createdAt: Date.now(), // Reset creation date
      reviews: [], // Don't duplicate reviews
      ratings: 0, // Reset ratings
      averageRating: 0, // Reset average rating
      popularity: 0, // Reset popularity
    };

    const duplicatedProduct = new Product(duplicatedProductData);

    await duplicatedProduct.save();

    // Update the Image collection to track usage
    await Promise.all(
      duplicatedProduct.images.map((fileUrl) =>
        Image.findOneAndUpdate(
          { url: fileUrl },
          {
            url: fileUrl,
            $addToSet: { usedInProducts: duplicatedProduct._id },
          },
          { upsert: true, new: true }
        )
      )
    );
    // Update analytics
    await Analytics.findOneAndUpdate(
      {},
      {
        $inc: {
          totalProducts: 1,
        },
      },
      { upsert: true, new: true }
    );

    createResponse(
      res,
      200,
      { duplicatedProduct },
      "Product duplicated successfully"
    );
  } catch (error) {
    console.error("Error duplicating product:", error);
    createResponse(res, 500, null, "Product duplication failed");
  }
};

// Delete a product
exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return createResponse(res, 404, null, "Product not found");
    }

    // Remove the product ID from the usedInProducts array in the Image collection
    await Image.updateMany(
      { usedInProducts: product._id },
      { $pull: { usedInProducts: product._id } }
    );

    // Delete all images associated with the product from Cloudflare R2 and the Image collection
    const imageDeletionPromises = product.images.map(async (imageUrl) => {
      const imageRecord = await Image.findOne({ url: imageUrl });

      // Check if the image is still used in other products
      if (imageRecord && imageRecord.usedInProducts.length === 0) {
        await deleteFromCloudflareR2(imageUrl); // Delete the image from Cloudflare R2
        await Image.findOneAndDelete({ url: imageUrl }); // Remove from Image collection
      }
    });

    await Promise.all(imageDeletionPromises);

    // Update analytics
    const imageCount = product.images.length;
    await Analytics.findOneAndUpdate(
      {},
      {
        $inc: {
          totalProducts: -1, // Decrement totalProducts
          totalImages: -imageCount, // Decrement totalImages by the number of images deleted
        },
      },
      { upsert: true, new: true }
    );

    createResponse(res, 200, null, "Product deleted successfully");
  } catch (error) {
    console.error("Error deleting product:", error);
    createResponse(res, 500, null, "Product deletion failed");
  }
};

// Get all products with advanced filtering, sorting, and pagination
exports.getAllProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    const categories = req.query.categories
      ? req.query.categories.split(",")
      : [];
    const sortBy = req.query.sortBy || "newest";

    const query = {};
    if (categories.length > 0) {
      query.category = { $in: categories };
    }

    let sortCriteria = { createdAt: -1 };
    switch (sortBy) {
      case "oldest":
        sortCriteria = { createdAt: 1 };
        break;
      case "popularity":
        sortCriteria = { popularity: -1 };
        break;
      case "bestRating":
        sortCriteria = { rating: -1 };
        break;
      case "relevant":
        sortCriteria = { relevanceScore: -1 };
        break;
      default:
        break;
    }

    // Exclude reviews from the response
    const products = await Product.find(query)
      .select("-reviews") // Exclude reviews field
      .sort(sortCriteria)
      .skip(skip)
      .limit(limit);

    const totalProducts = await Product.countDocuments(query);

    createResponse(
      res,
      200,
      {
        products,
        pagination: {
          totalProducts,
          currentPage: page,
          totalPages: Math.ceil(totalProducts / limit),
        },
      },
      "Products retrieved successfully"
    );
  } catch (error) {
    console.error("Error retrieving products:", error);
    createResponse(res, 500, null, "Failed to retrieve products");
  }
};
// Get a single product by ID
exports.getSingleProduct = async (req, res) => {
  try {
    const { id } = req.params;
    // Exclude reviews field from the result
    const product = await Product.findById(id).select("-reviews");

    if (!product) {
      return createResponse(res, 404, null, "Product not found");
    }

    product.popularity = (product.popularity || 0) + 1;
    await product.save();

    createResponse(res, 200, { product }, "Product retrieved successfully");
  } catch (error) {
    console.error("Error retrieving product:", error);
    createResponse(res, 500, null, "Failed to retrieve product");
  }
};

// Update a product (including images)
exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);
    if (!product) {
      return createResponse(res, 404, null, "Product not found");
    }

    // Parse imagesDeleted from request body
    const imagesDeleted = req.body.imagesDeleted
      ? JSON.parse(req.body.imagesDeleted)
      : [];

    // Delete unwanted images and their thumbnails from Cloudflare R2 and Image collection
    for (const imageUrl of imagesDeleted) {
      const imageRecord = await Image.findOne({ url: imageUrl });

      // Check if the image is still used in other products
      if (imageRecord && imageRecord.usedInProducts.length === 0) {
        await deleteFromCloudflareR2(imageUrl); // Delete the image from Cloudflare R2
        await Image.findOneAndDelete({ url: imageUrl }); // Remove from Image collection

        // Delete the corresponding thumbnail
        const thumbnailUrl = imageUrl.replace(/\.[^/.]+$/, "_thumbnail$&");
        await deleteFromCloudflareR2(thumbnailUrl); // Delete the thumbnail from Cloudflare R2
        await Image.findOneAndDelete({ url: thumbnailUrl }); // Remove thumbnail from Image collection
      }
    }

    // Get the remaining images and their corresponding thumbnails after deletion
    let updatedImages = product.images.filter(
      (img) => !imagesDeleted.includes(img)
    );
    let updatedThumbnails = updatedImages.map(
      (img) => img.replace(/\.[^/.]+$/, "_thumbnail$&") // Generate thumbnail URLs
    );

    if (req.files && req.files.length > 0) {
      const newImageUrls = await Promise.all(
        req.files.map(async (file) => {
          const { originalFileUrl, thumbnailFileUrl } = await uploadFile(file);
          await Image.create({
            url: originalFileUrl,
            thumbnailUrl: thumbnailFileUrl,
          });
          return { originalFileUrl, thumbnailFileUrl };
        })
      );

      updatedImages = [
        ...updatedImages,
        ...newImageUrls.map((img) => img.originalFileUrl),
      ];
      updatedThumbnails = [
        ...updatedThumbnails,
        ...newImageUrls.map((img) => img.thumbnailFileUrl),
      ];
    }

    // Parse and validate sizeVariations
    const sizeVariations = req.body.sizeVariations
      ? JSON.parse(req.body.sizeVariations).map((variation) => ({
          size: variation.size,
          stock: variation.stock,
        }))
      : undefined;

    // Parse and validate colorVariations
    const colorVariations = req.body.colorVariations
      ? JSON.parse(req.body.colorVariations).map((variation) => ({
          color: variation.color,
          image: variation.image,
          stock: variation.stock,
        }))
      : undefined;

    // Sanitize HTML inputs to prevent XSS attacks
    const sanitizedDescription = req.body.description
      ? sanitizeHtml(req.body.description)
      : null;
    const sanitizedCareGuide = req.body.careGuide
      ? sanitizeHtml(req.body.careGuide)
      : null;
    const sanitizedShortDescription = req.body.shortDescription
      ? sanitizeHtml(req.body.shortDescription)
      : null;
    const sanitizedCoreFeatures = req.body.coreFeatures
      ? sanitizeHtml(req.body.coreFeatures)
      : null;

    // Prepare updated data
    const updatedData = {
      ...req.body,
      images: updatedImages,
      thumbnails: updatedThumbnails,
      tags: req.body.tags || [], // Use tags directly as an array
      category: req.body.category || [], // Use category directly as an array
      ...(sizeVariations && { sizeVariations }),
      ...(colorVariations && { colorVariations }),
      ...(sanitizedDescription && { description: sanitizedDescription }),
      ...(sanitizedCareGuide && { careGuide: sanitizedCareGuide }),
      ...(sanitizedShortDescription && {
        shortDescription: sanitizedShortDescription,
      }),
      ...(sanitizedCoreFeatures && { coreFeatures: sanitizedCoreFeatures }),
    };

    // Update product
    const updatedProduct = await Product.findByIdAndUpdate(id, updatedData, {
      new: true,
    });

    // Update the analytics collection
    const imageCount = updatedImages.length - product.images.length;
    await Analytics.findOneAndUpdate(
      {},
      { $inc: { totalImages: imageCount } },
      { upsert: true, new: true }
    );

    createResponse(
      res,
      200,
      { updatedProduct },
      "Product updated successfully"
    );
  } catch (error) {
    console.error("Error updating product:", error);
    createResponse(res, 500, null, "Product update failed");
  }
};

exports.reorderImages = async (req, res) => {
  try {
    const { id } = req.params;
    const { images } = req.body;

    if (!Array.isArray(images)) {
      return createResponse(res, 400, null, "Invalid request format");
    }

    const product = await Product.findById(id);
    if (!product) {
      return createResponse(res, 404, null, "Product not found");
    }

    // Prepare new thumbnails based on the new images order
    const thumbnails = images.map((img) => {
      const extension = img.split(".").pop();
      return img.replace(`.${extension}`, `_thumbnail.${extension}`);
    });

    // Only update images and thumbnails fields
    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      { images, thumbnails },
      { new: true, runValidators: false } // skip validation for other fields
    );

    createResponse(
      res,
      200,
      { product: updatedProduct },
      "Images and thumbnails reordered successfully"
    );
  } catch (error) {
    console.error("Error reordering images:", error);
    createResponse(res, 500, null, "Failed to reorder images");
  }
};

exports.getProductsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;
    const sort = req.query.sort || "relevance";

    // Filter parameters
    const priceRange = req.query.price;
    const inStock = req.query.inStock === "true";
    const size = req.query.size;
    const color = req.query.color;

    let products = [];
    let totalProducts = 0;

    // Build the base query
    let query = {};

    if (category !== "all") {
      query.category = category;
    }

    if (inStock) {
      query.outOfStock = { $ne: true };
    }

    if (size) {
      query["sizeVariations.size"] = { $regex: new RegExp(size, "i") };
    }

    // Color filter - check both colors array and colorVariations.color
    if (color) {
      query.$or = [
        { colors: { $regex: new RegExp(color, "i") } },
        { "colorVariations.color": { $regex: new RegExp(color, "i") } },
      ];
    }

    // Price range filter
    if (priceRange) {
      let minPrice = 0,
        maxPrice = 1000000;
      if (priceRange.includes("-")) {
        [minPrice, maxPrice] = priceRange.split("-").map(Number);
      } else {
        minPrice = Number(priceRange);
      }
      const priceQuery = [
        { discountedPrice: { $gte: minPrice, $lte: maxPrice } },
        {
          discountedPrice: { $exists: false },
          originalPrice: { $gte: minPrice, $lte: maxPrice },
        },
      ];
      if (query.$or && color) {
        query = {
          ...query,
          $and: [{ $or: query.$or }, { $or: priceQuery }],
        };
        delete query.$or;
      } else {
        query.$or = priceQuery;
      }
    }

    // Determine sorting criteria
    let sortCriteria = {};
    switch (sort) {
      case "relevance":
        if (category !== "all") {
          const allProducts = await Product.find(query);
          const prioritized = allProducts.filter((product) =>
            product.priority?.some((p) => p.category === category)
          );
          if (prioritized.length > 0) {
            const sorted = prioritized.sort((a, b) => {
              const aPriority =
                a.priority.find((p) => p.category === category)?.order ||
                Infinity;
              const bPriority =
                b.priority.find((p) => p.category === category)?.order ||
                Infinity;
              return aPriority - bPriority;
            });
            products = sorted.slice(skip, skip + limit);
            totalProducts = prioritized.length;
            return createResponse(
              res,
              200,
              {
                products,
                pagination: {
                  totalProducts,
                  currentPage: page,
                  totalPages: Math.ceil(totalProducts / limit),
                },
              },
              "Products retrieved successfully"
            );
          }
        }
        sortCriteria = { createdAt: -1 };
        break;
      case "popularity":
        sortCriteria = { popularity: -1, createdAt: -1 };
        break;
      case "price-low":
        sortCriteria = { $sort: { discountedPrice: 1, originalPrice: 1 } };
        break;
      case "price-high":
        sortCriteria = { $sort: { discountedPrice: -1, originalPrice: -1 } };
        break;
      case "newest":
        sortCriteria = { createdAt: -1 };
        break;
      case "rating":
        sortCriteria = { averageRating: -1, createdAt: -1 };
        break;
      default:
        sortCriteria = { createdAt: -1 };
        break;
    }

    // Use aggregation for price sorting, otherwise use find
    if (sort === "price-low" || sort === "price-high") {
      // Build aggregation pipeline
      const pipeline = [
        { $match: query },
        sortCriteria,
        { $skip: skip },
        { $limit: limit },
        { $project: { reviews: 0 } }, // Exclude reviews field
      ];
      const countPipeline = [{ $match: query }, { $count: "total" }];
      const [productsResult, countResult] = await Promise.all([
        Product.aggregate(pipeline),
        Product.aggregate(countPipeline),
      ]);
      products = productsResult;
      totalProducts = countResult[0]?.total || 0;
    } else {
      [products, totalProducts] = await Promise.all([
        Product.find(query)
          .select("-reviews") // Exclude reviews field
          .sort(sortCriteria)
          .skip(skip)
          .limit(limit),
        Product.countDocuments(query),
      ]);
    }

    createResponse(
      res,
      200,
      {
        products,
        pagination: {
          totalProducts,
          currentPage: page,
          totalPages: Math.ceil(totalProducts / limit),
        },
      },
      "Products retrieved successfully"
    );
  } catch (error) {
    console.error("Error retrieving products by category:", error);
    createResponse(res, 500, null, "Failed to retrieve products by category");
  }
};

// search products by name/category/tags
exports.searchProducts = async (req, res) => {
  try {
    const { query } = req.query; // Get the search query from the request parameters
    const page = parseInt(req.query.page) || 1; // Default to page 1
    const limit = parseInt(req.query.limit) || 12; // Default to 12 items per page
    const skip = (page - 1) * limit;

    // Fetch products by search query with pagination, exclude unlisted products, and project required fields
    const products = await Product.find({
      $and: [
        {
          $or: [
            { name: { $regex: query, $options: "i" } },
            { category: { $regex: query, $options: "i" } },
            { tags: { $regex: query, $options: "i" } },
          ],
        },
        { unlist: false }, // Exclude unlisted products
      ],
    })
      .select("images _id name outOfStock discountedPrice originalPrice") // Project only required fields
      .skip(skip)
      .limit(limit);

    const totalProducts = await Product.countDocuments({
      $and: [
        {
          $or: [
            { name: { $regex: query, $options: "i" } },
            { category: { $regex: query, $options: "i" } },
            { tags: { $regex: query, $options: "i" } },
          ],
        },
        { unlist: false }, // Exclude unlisted products
      ],
    });

    createResponse(
      res,
      200,
      {
        products,
        pagination: {
          totalProducts,
          currentPage: page,
          totalPages: Math.ceil(totalProducts / limit),
        },
      },
      "Products retrieved successfully"
    );
  } catch (error) {
    console.error("Error retrieving products by search:", error);
    createResponse(res, 500, null, "Failed to retrieve products by search");
  }
};

// search product by name/productId/discountedPrice
exports.searchProductAdmin = async (req, res) => {
  try {
    const { query, searchType } = req.query; // Get the search query from the request parameters, searchType can be 'name', 'productId', or 'discountedPrice'
    const page = parseInt(req.query.page) || 1; // Default to page 1
    const limit = parseInt(req.query.limit) || 12; // Default to 12 items per page
    const skip = (page - 1) * limit;
    let searchCriteria = {};
    // Build the search criteria based on the searchType
    if (searchType === "name") {
      searchCriteria = { name: { $regex: query, $options: "i" } }; // Search by name
    } else if (searchType === "productId") {
      searchCriteria = { _id: query }; // Search by product ID
    } else if (searchType === "discountedPrice") {
      const price = parseFloat(query);
      if (isNaN(price)) {
        return createResponse(res, 400, null, "Invalid price format");
      }
      searchCriteria = { discountedPrice: price }; // Search by discounted price
    } else {
      return createResponse(res, 400, null, "Invalid search type");
    }
    // Fetch products based on the search criteria with pagination, exclude unlisted products, and project required fields
    const products = await Product.find({
      $and: [searchCriteria, { unlist: false }], // Exclude unlisted products
    })
      .select("images _id name outOfStock discountedPrice originalPrice") // Project only required fields
      .skip(skip)
      .limit(limit);
    const totalProducts = await Product.countDocuments({
      $and: [searchCriteria, { unlist: false }], // Exclude unlisted products
    });
    createResponse(
      res,
      200,
      {
        products,
        pagination: {
          totalProducts,
          currentPage: page,
          totalPages: Math.ceil(totalProducts / limit),
        },
      },
      "Products retrieved successfully"
    );
  } catch (error) {
    console.error("Error retrieving products by search:", error);
    createResponse(res, 500, null, "Failed to retrieve products by search");
  }
};

// get frequently bought together products also don't include the current product in the response

exports.getFrequentlyBoughtTogether = async (req, res) => {
  try {
    const { id } = req.params; // Get the product ID from the request parameters
    const product = await Product.findById(id);
    if (!product) {
      return createResponse(res, 404, null, "Product not found");
    }

    // Fetch 4 random products excluding the current product
    const randomProducts = await Product.aggregate([
      { $match: { _id: { $ne: product._id } } }, // Exclude the current product
      { $sample: { size: 4 } }, // Randomly select 4 products
    ]);

    // Select 2 unique products from the random products
    const frequentlyBoughtProducts = randomProducts.slice(0, 2);

    if (frequentlyBoughtProducts.length === 0) {
      return createResponse(
        res,
        404,
        null,
        "No frequently bought together products found"
      );
    }

    createResponse(
      res,
      200,
      { products: frequentlyBoughtProducts },
      "Frequently bought together products retrieved successfully"
    );
  } catch (error) {
    console.error(
      "Error retrieving frequently bought together products:",
      error
    );
    createResponse(
      res,
      500,
      null,
      "Failed to retrieve frequently bought together products"
    );
  }
};

exports.getRelatedProducts = async (req, res) => {
  try {
    const { id } = req.params; // Get the product ID from the request parameters
    const product = await Product.findById(id);
    if (!product) {
      return createResponse(res, 404, null, "Product not found");
    }

    // Fetch related products based on category excluding the current product
    let relatedProducts = await Product.find({
      _id: { $ne: product._id },
      category: { $in: product.category },
    }).limit(4);

    // If fewer than 4 related products are found, fetch random products to make up the difference
    if (relatedProducts.length < 4) {
      const additionalProducts = await Product.aggregate([
        {
          $match: {
            _id: { $nin: [product._id, ...relatedProducts.map((p) => p._id)] },
          },
        }, // Exclude current and already fetched products
        { $sample: { size: 4 - relatedProducts.length } }, // Fetch the remaining number of products
      ]);
      relatedProducts = [...relatedProducts, ...additionalProducts];
    }

    createResponse(
      res,
      200,
      { products: relatedProducts },
      "Related products retrieved successfully"
    );
  } catch (error) {
    console.error("Error retrieving related products:", error);
    createResponse(res, 500, null, "Failed to retrieve related products");
  }
};

exports.getAllDetails = async (req, res) => {
  try {
    const { id } = req.params;

    // Fetch the product details, excluding reviews
    const product = await Product.findById(id).select("-reviews");
    if (!product) {
      return createResponse(res, 404, null, "Product not found");
    }

    // increment the popularity of that product using findByIdAndUpdate
    await Product.findByIdAndUpdate(id, { $inc: { popularity: 1 } });

    // Fetch related products based on category excluding the current product, exclude reviews
    let relatedProducts = await Product.find({
      _id: { $ne: product._id },
      category: { $in: product.category },
    })
      .select("-reviews")
      .limit(4);

    // If fewer than 4 related products are found, fetch random products to make up the difference
    if (relatedProducts.length < 4) {
      const additionalProducts = await Product.aggregate([
        {
          $match: {
            _id: { $nin: [product._id, ...relatedProducts.map((p) => p._id)] },
          },
        },
        { $sample: { size: 4 - relatedProducts.length } },
        { $project: { reviews: 0 } }, // Exclude reviews field
      ]);
      relatedProducts = [...relatedProducts, ...additionalProducts];
    }

    // Fetch frequently bought together products (2 random products excluding the current product), exclude reviews
    const frequentlyBoughtTogether = await Product.aggregate([
      {
        $match: {
          _id: { $ne: product._id },
          category: { $in: ["frequently_bought_together"] },
        },
      },
      { $sample: { size: 2 } },
      { $project: { reviews: 0 } }, // Exclude reviews field
    ]);

    createResponse(
      res,
      200,
      {
        product,
        relatedProducts,
        frequentlyBoughtTogether,
      },
      "Product details, related products, and frequently bought together items retrieved successfully"
    );
  } catch (error) {
    console.error("Error retrieving all details:", error);
    createResponse(res, 500, null, "Failed to retrieve all details");
  }
};
// get all products for admin by category and sort them by popularity  no pagination

exports.getAllProductsForAdmin = async (req, res) => {
  try {
    const { category } = req.params; // Get the category from the request parameters

    const products = await Product.find({
      category: { $in: category.split(",") },
    })
      .select("-reviews") // Exclude reviews field
      .sort({ popularity: -1 });

    createResponse(res, 200, { products }, "Products retrieved successfully");
  } catch (error) {
    console.error("Error retrieving products for admin:", error);
    createResponse(res, 500, null, "Failed to retrieve products for admin");
  }
};

// Update priority per category
exports.updateCategoryPriority = async (req, res) => {
  const { category, products } = req.body;

  if (!category || !Array.isArray(products)) {
    return res.status(400).json({ message: "Invalid data format." });
  }

  try {
    const bulkOps = products.map(({ productId, order }) => ({
      updateOne: {
        filter: { _id: productId, "priority.category": category },
        update: {
          $set: {
            "priority.$.order": order,
          },
        },
      },
    }));

    // This adds the category-order if it didn't exist in the product
    const insertOps = products.map(({ productId, order }) => ({
      updateOne: {
        filter: {
          _id: productId,
          "priority.category": { $ne: category },
        },
        update: {
          $push: {
            priority: { category, order },
          },
        },
      },
    }));

    await Product.bulkWrite([...bulkOps, ...insertOps]);

    res.status(200).json({ message: "Priority updated successfully." });
  } catch (err) {
    console.error("Priority update error:", err);
    res.status(500).json({ message: "Internal Server Error", error: err });
  }
};

// get all product according to category and sort them by priority no pagination

exports.getAllProductsByPriority = async (req, res) => {
  try {
    const { category } = req.query; // Get the category from the request parameters

    // Validate that the category parameter exists
    if (!category) {
      return createResponse(res, 400, null, "Category parameter is required");
    }

    const productsData = await Product.find({
      category: category, // Match the single category directly
    }).sort({ "priority.order": 1 });

    // Group products by category and sort by order
    const groupedProducts = productsData
      .map((product) => {
        const priorityCategory = product.priority.find(
          (p) => p.category === category
        );

        return {
          _id: product._id,
          name: product.name,
          order: priorityCategory ? priorityCategory.order : null, // Send only the relevant order
          categories: product.category,
          images: product.images,
          thumbnails: product.thumbnails,
        };
      })
      .sort((a, b) => a.order - b.order); // Sort by order within the category

    createResponse(
      res,
      200,
      { products: groupedProducts },
      "Products retrieved successfully"
    );
  } catch (error) {
    console.error("Error retrieving products by priority:", error);
    createResponse(res, 500, null, "Failed to retrieve products by priority");
  }
};

// For meta

exports.getProductsByCategoryMeta = async (req, res) => {
  try {
    const { category } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;
    const filter = req.query.filter;

    let products = [];
    let totalProducts = 0;

    if (category == "oversized-tees") {
      products = await Product.find({})
        .select("-reviews")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);
      totalProducts = await Product.countDocuments({});
    } else if (filter === "priority") {
      const allProducts = await Product.find({ category }).select("-reviews");
      const prioritized = allProducts.filter((product) =>
        product.priority?.some((p) => p.category === category)
      );

      if (prioritized.length > 0) {
        const sorted = prioritized.sort((a, b) => {
          const aPriority =
            a.priority.find((p) => p.category === category)?.order || Infinity;
          const bPriority =
            b.priority.find((p) => p.category === category)?.order || Infinity;
          return aPriority - bPriority;
        });

        products = sorted.slice(skip, skip + limit);
        totalProducts = prioritized.length;
      } else {
        products = await Product.find({ category })
          .select("-reviews")
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit);
        totalProducts = await Product.countDocuments({ category });
      }
    } else {
      products = await Product.find({ category })
        .select("-reviews")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);
      totalProducts = await Product.countDocuments({ category });
    }

    createResponse(
      res,
      200,
      {
        products,
        pagination: {
          totalProducts,
          currentPage: page,
          totalPages: Math.ceil(totalProducts / limit),
        },
      },
      "Products retrieved successfully"
    );
  } catch (error) {
    console.error("Error retrieving products by category:", error);
    createResponse(res, 500, null, "Failed to retrieve products by category");
  }
};
// Toggle isSpecial field

exports.toggleIsSpecial = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) {
      return createResponse(res, 404, null, "Product not found");
    }

    product.isSpecial = !product.isSpecial;
    await product.save();

    createResponse(
      res,
      200,
      { product },
      "isSpecial field toggled successfully"
    );
  } catch (error) {
    console.error("Error toggling isSpecial field:", error);
    createResponse(res, 500, null, "Failed to toggle isSpecial field");
  }
};

exports.togglePrebook = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) {
      return createResponse(res, 404, null, "Product not found");
    }

    product.preeBook = !product.preeBook;
    await product.save();

    createResponse(
      res,
      200,
      { product },
      "isSpecial field toggled successfully"
    );
  } catch (error) {
    console.error("Error toggling isSpecial field:", error);
    createResponse(res, 500, null, "Failed to toggle isSpecial field");
  }
};

const s3 = new S3Client({
  region: "auto",
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

exports.generateThumbnailsForExistingProducts = async (req, res) => {
  try {
    const products = await Product.find({ thumbnails: { $exists: false } });

    if (products.length === 0) {
      return createResponse(
        res,
        200,
        null,
        "No products require thumbnail generation"
      );
    }

    for (const product of products) {
      const newThumbnails = [];

      for (const imageUrl of product.images) {
        try {
          const imageBuffer = await axios({
            url: imageUrl,
            method: "get",
            responseType: "arraybuffer",
          }).then((response) => response.data);

          const thumbnailBuffer = await sharp(imageBuffer)
            .resize(720, 720)
            .toBuffer();

          const thumbnailName = imageUrl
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
          newThumbnails.push(thumbnailUrl);
        } catch (error) {
          console.error(`Failed to process image URL: ${imageUrl}`, error);
          continue;
        }
      }

      // Update the product with the new thumbnails
      product.thumbnails = newThumbnails;
      await Product.findByIdAndUpdate(
        product._id,
        { thumbnails: newThumbnails },
        { new: true }
      );
    }

    createResponse(
      res,
      200,
      null,
      "Thumbnails generated and updated successfully"
    );
  } catch (error) {
    console.error("Error generating thumbnails for existing products:", error);
    createResponse(
      res,
      500,
      null,
      "Failed to generate thumbnails for existing products"
    );
  }
};
