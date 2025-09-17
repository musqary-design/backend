const express = require("express");
const {
  createProduct,
  duplicateProduct,
  deleteProduct,
  getAllProducts,
  updateProduct,
  getSingleProduct,
  searchProducts,
  getProductsByCategory,
  getFrequentlyBoughtTogether,
  getRelatedProducts,
  reorderImages,
  getAllDetails,
  updateCategoryPriority,
  getAllProductsByPriority,
  getProductsByCategoryMeta,
  toggleIsSpecial,
  togglePrebook,
  generateThumbnailsForExistingProducts,
  searchProductAdmin
} = require("../controllers/productController");
const { verifyAdmin } = require("../middleware/authmiddleware");
const { multipleUpload } = require("../controllers/uploadController");

const router = express.Router();

// Route to create a new product
router.post("/admin/add", verifyAdmin, multipleUpload, createProduct);
// Route to duplicate a product
router.post("/admin/duplicate", verifyAdmin, duplicateProduct);

// Route to delete a product
router.delete("/admin/delete/:id", verifyAdmin, deleteProduct);

// Route to get all product details
router.get("/get-product", getAllProducts);
// Route to get a single product by ID
router.get("/get-product/:id", getSingleProduct);

// Route to search products by name
router.get("/search", searchProducts);

// Route to search products by name for admin
router.get("/admin/search", verifyAdmin, searchProductAdmin);
// Route to get products by category
router.get("/get-product-category/:category", getProductsByCategory);
//* Route to get products by category meta
router.get("/get-product-category-meta/:category", getProductsByCategoryMeta);

// Route to update a product (including images)
router.put("/admin/update/:id", verifyAdmin, multipleUpload, updateProduct);
// Route to reorder images of a product
router.put("/admin/reorder-images/:id", verifyAdmin, reorderImages);

// get frequently bought together products
router.get(
  "/get-product-category/frequently_bought_together/:id",
  getFrequentlyBoughtTogether
);
// Route to get frequently bought together products
router.get("/get-product-category/related_products/:id", getRelatedProducts);

router.get("/get-product-all-details/:id", getAllDetails);

// Route to update bulk priority of products
router.patch("/admin/update-priority", verifyAdmin, updateCategoryPriority);
// Route to get all products by priority
router.get("/get-product-all-details", getAllProductsByPriority);
// toggle special

router.patch("/admin/update-special/:id", verifyAdmin, toggleIsSpecial);

// toggle togglePrebook
router.patch("/admin/update-prebook/:id", verifyAdmin, togglePrebook);
//! Route to generate thumbnails for existing products
// router.post( "/generate-thumbnails",generateThumbnailsForExistingProducts);
module.exports = router;
