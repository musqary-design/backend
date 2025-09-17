const Product = require("../models/product");
const Order = require("../models/order");
const User = require("../models/user");
const jwt = require("jsonwebtoken");

const mongoose = require("mongoose");

// Helper: Check if user has ordered the product
async function hasOrderedProduct(userId, productId) {
  const orders = await Order.find({
    user: userId,
    "products.product": productId,
    paymentStatus: "Completed",
  });
  return orders.length > 0;
}

// Helper to get rating stats
function getRatingStats(reviews) {
  const starCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const userSet = new Set();
  let totalRatings = 0;
  reviews.forEach((r) => {
    if (r.rating) {
      totalRatings++;
      userSet.add(r.user?.toString());
      if (starCounts[r.rating] !== undefined) starCounts[r.rating]++;
    }
  });
  return {
    totalRatings,
    totalUsersRated: userSet.size,
    starCounts,
  };
}

// Add a review
exports.addReview = async (req, res) => {
  try {
    const { productId, rating, comment, name, title } = req.body;
    const userId = req.user.id;

    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    // Check if user has ordered the product
    const certifiedBuyer = await hasOrderedProduct(userId, productId);

    // Prevent duplicate review
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const alreadyReviewed = product.reviews.find(
      (r) => r.user.toString() === userId.toString()
    );
    if (alreadyReviewed)
      return res.status(400).json({ message: "Review already exists" });

    product.reviews.push({
      user: userId,
      rating,
      name,
      comment,
      title,
      certifiedBuyer,
    });

    // Update averageRating
    product.averageRating =
      Number(
        (
          product.reviews.reduce((sum, r) => sum + r.rating, 0) /
          product.reviews.length
        ).toFixed(1)
      );

    await product.save();
    res
      .status(201)
      .json({ message: "Review added", review: product.reviews.slice(-1)[0] });
  } catch (err) {
    res.status(500).json({ message: "Error adding review", error: err });
  }
};

// Get reviews for a product (paginated), with myreview field
exports.getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const sort = req.query.sort || "createdAt";
    if (!["newest", "oldest", "highest", "lowest"].includes(sort)) {
      return res.status(400).json({ message: "Invalid sort option" });
    }
    const token = req.headers.authorization?.split(" ")[1];
    let userId = null;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userId = decoded?.id;
      } catch (err) {
        userId = null;
      }
    }

    const product = await Product.findById(productId).populate(
      "reviews.user",
      "name"
    );
    if (!product) return res.status(404).json({ message: "Product not found" });

    let reviews = [...product.reviews];
    if (sort === "newest") {
      reviews.sort((a, b) => b._id.getTimestamp() - a._id.getTimestamp());
    } else if (sort === "oldest") {
      reviews.sort((a, b) => a._id.getTimestamp() - b._id.getTimestamp());
    } else if (sort === "highest") {
      reviews.sort((a, b) => b.rating - a.rating);
    } else if (sort === "lowest") {
      reviews.sort((a, b) => a.rating - b.rating);
    }
    reviews = reviews.slice((page - 1) * limit, page * limit);

    // Find my review
    let myreview = null;
    if (userId) {
      myreview =
        product.reviews.find(
          (r) => r.user._id.toString() === userId.toString()
        ) || null;
    }

    const ratingStats = getRatingStats(product.reviews);

    res.status(200).json({
      reviews,
      myreview,
      total: product.reviews.length,
      page,
      totalPages: Math.ceil(product.reviews.length / limit),
      product: {
        name: product.name,
        thumbnail: product.images?.[0] || null,
        averageRating: product.averageRating,
        totalRatings: ratingStats.totalRatings,
        totalUsersRated: ratingStats.totalUsersRated,
        starCounts: ratingStats.starCounts,
      },
    });
  } catch (err) {
    console.error("Error fetching reviews:", err);
    res.status(500).json({ message: "Error fetching reviews", error: err });
  }
};

// getAllReviewsAdmin with pagination, sorting, and filtering
exports.getAllReviewsAdmin = async (req, res) => {
  try {
    const { productId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const sort = req.query.sort || "createdAt";
    if (!["newest", "oldest", "highest", "lowest"].includes(sort)) {
      return res.status(400).json({ message: "Invalid sort option" });
    }

    const product = await Product.findById(productId).populate(
      "reviews.user",
      "name"
    );
    if (!product) return res.status(404).json({ message: "Product not found" });

    let reviews = [...product.reviews];
    if (sort === "newest") {
      reviews.sort((a, b) => b._id.getTimestamp() - a._id.getTimestamp());
    } else if (sort === "oldest") {
      reviews.sort((a, b) => a._id.getTimestamp() - b._id.getTimestamp());
    } else if (sort === "highest") {
      reviews.sort((a, b) => b.rating - a.rating);
    } else if (sort === "lowest") {
      reviews.sort((a, b) => a.rating - b.rating);
    }

    reviews = reviews.slice((page - 1) * limit, page * limit);

    const ratingStats = getRatingStats(product.reviews);

    res.status(200).json({
      reviews,
      total: product.reviews.length,
      page,
      totalPages: Math.ceil(product.reviews.length / limit),
      product: {
        name: product.name,
        thumbnail: product.thumbnails?.[0] || null,
        averageRating: product.averageRating,
        totalRatings: ratingStats.totalRatings,
        totalUsersRated: ratingStats.totalUsersRated,
        starCounts: ratingStats.starCounts,
      },
    });
  } catch (err) {
    console.error("Error fetching reviews:", err);
    res.status(500).json({ message: "Error fetching reviews", error: err });
  }
};

// Edit a review

exports.editReview = async (req, res) => {
  try {
    const { productId, reviewId } = req.params;
    const { rating, comment, name, title } = req.body;
    const userId = req.user.id;

    // Check if user has ordered the product
    const certifiedBuyer = await hasOrderedProduct(userId, productId);

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const review = product.reviews.id(reviewId);
    if (!review) return res.status(404).json({ message: "Review not found" });
    if (review.user.toString() !== userId.toString())
      return res.status(403).json({ message: "Not authorized" });

    review.rating = rating;
    review.comment = comment;
    review.certifiedBuyer = certifiedBuyer;
    review.name = name;
    review.title = title;

    // Update averageRating
    product.averageRating =
      Number(
        (
          product.reviews.reduce((sum, r) => sum + r.rating, 0) /
          product.reviews.length
        ).toFixed(1)
      );

    await product.save();
    res.status(200).json({ message: "Review updated", review });
  } catch (err) {
    res.status(500).json({ message: "Error editing review", error: err });
  }
};

// Delete a review
exports.deleteReview = async (req, res) => {
  try {
    const { productId, reviewId } = req.params;
    const userId = req.user.id;

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const review = product.reviews.id(reviewId);
    if (!review) return res.status(404).json({ message: "Review not found" });
    if (review.user.toString() !== userId.toString())
      return res.status(403).json({ message: "Not authorized" });

    // Remove the review using pull
    product.reviews.pull(reviewId);

    // Update averageRating
    product.averageRating =
      product.reviews.length > 0
        ? Number(
            (
              product.reviews.reduce((sum, r) => sum + r.rating, 0) /
              product.reviews.length
            ).toFixed(1)
          )
        : 0;

    await product.save();
    res.status(200).json({ message: "Review deleted" });
  } catch (err) {
    console.log("Error deleting review:", err);
    res.status(500).json({ message: "Error deleting review", error: err });
  }
};

// Add a fake review (admin only)
exports.addFakeReview = async (req, res) => {
  try {
    const { productId, rating, comment, name, title } = req.body;
    const userId = req.user.id;

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    // Add fake review with static email and certifiedBuyer true
    product.reviews.push({
      user: userId,
      rating,
      comment,
      name,
      title,
      certifiedBuyer: true,
    });

    // Update averageRating
    product.averageRating =
      Number(
        (
          product.reviews.reduce((sum, r) => sum + r.rating, 0) /
          product.reviews.length
        ).toFixed(1)
      );

    await product.save();
    res.status(201).json({
      message: "Fake review added",
      review: product.reviews.slice(-1)[0],
    });
  } catch (err) {
    res.status(500).json({ message: "Error adding fake review", error: err });
  }
};

// Admin edit review (can update certifiedBuyer, but not user)
exports.adminEditReview = async (req, res) => {
  try {
    const { productId, reviewId } = req.params;
    const { rating, comment, name, title, certifiedBuyer } = req.body;

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const review = product.reviews.id(reviewId);
    if (!review) return res.status(404).json({ message: "Review not found" });

    // Only update allowed fields
    if (rating !== undefined) review.rating = rating;
    if (comment !== undefined) review.comment = comment;
    if (name !== undefined) review.name = name;
    if (title !== undefined) review.title = title;
    if (certifiedBuyer !== undefined) review.certifiedBuyer = certifiedBuyer;

    // Update averageRating
    product.averageRating =
      product.reviews.length > 0
        ? Number(
            (
              product.reviews.reduce((sum, r) => sum + r.rating, 0) /
              product.reviews.length
            ).toFixed(1)
          )
        : 0;

    await product.save();
    res.status(200).json({ message: "Review updated", review });
  } catch (err) {
    res.status(500).json({ message: "Error editing review", error: err });
  }
};

// Admin delete review
exports.adminDeleteReview = async (req, res) => {
  try {
    const { productId, reviewId } = req.params;

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const review = product.reviews.id(reviewId);
    if (!review) return res.status(404).json({ message: "Review not found" });

    product.reviews.pull(reviewId);

    // Update averageRating
    product.averageRating =
      product.reviews.length > 0
        ? Number(
            (
              product.reviews.reduce((sum, r) => sum + r.rating, 0) /
              product.reviews.length
            ).toFixed(1)
          )
        : 0;

    await product.save();
    res.status(200).json({ message: "Review deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting review", error: err });
  }
};

// Add bulk fake reviews (admin only)
exports.addBulkFakeReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    const reviewsData = req.body;
    const userId = req.user.id;

    if (!Array.isArray(reviewsData)) {
      return res.status(400).json({ message: "Request body must be an array of reviews" });
    }

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    const addedReviews = [];

    // Add each review
    reviewsData.forEach(reviewData => {
      const { rating, comment, name, title } = reviewData;
      
      const newReview = {
        user: userId,
        rating,
        comment,
        name,
        title,
        certifiedBuyer: true,
      };
      
      product.reviews.push(newReview);
      addedReviews.push(newReview);
    });

    // Update averageRating once after all reviews are added
    product.averageRating =
      Number(
        (
          product.reviews.reduce((sum, r) => sum + r.rating, 0) /
          product.reviews.length
        ).toFixed(1)
      );

    await product.save();
    
    res.status(201).json({
      message: `${addedReviews.length} fake reviews added successfully`,
      reviewsAdded: addedReviews.length,
      newAverageRating: product.averageRating
    });
  } catch (err) {
    res.status(500).json({ message: "Error adding bulk fake reviews", error: err });
  }
};
