const Cart = require("../models/cart");
const Product = require("../models/product");

// Add item to cart
const addToCart = async (req, res) => {
  const { productId, quantity = 1, size } = req.body;

  if (quantity < 1) {
    return res.status(400).json({ error: "Quantity must be at least 1" });
  }
  if (!productId || !size) {
    return res
      .status(400)
      .json({ error: "Product ID, quantity, and size are required" });
  }

  try {
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
      cart = new Cart({ user: req.user.id, items: [] });
    }

    const existingItem = cart.items.find(
      (item) => item.product.toString() === productId && item.size === size
    );
    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.items.push({ product: productId, quantity, size });
    }

    cart.updatedAt = Date.now();
    await cart.save();

    res.status(200).json({ message: "Item added to cart", cart });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
};

// Get cart items
const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id }).populate(
      "items.product"
    );
    if (!cart) {
      return res.status(404).json({ error: "Cart not found" });
    }

    // Remove items with null product from cart and persist the change
    const filteredItems = cart.items.filter((item) => item.product !== null);
    if (filteredItems.length !== cart.items.length) {
      cart.items = filteredItems;
      cart.updatedAt = Date.now();
      await cart.save();
    }

    res.status(200).json(cart);
  } catch (error) {
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
};

// Remove item from cart
const removeFromCart = async (req, res) => {
  const { productId, size } = req.body;

  if (!productId || !size) {
    return res.status(400).json({ error: "Product ID and size are required" });
  }

  try {
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
      return res.status(404).json({ error: "Cart not found" });
    }

    cart.items = cart.items.filter(
      (item) => !(item.product.toString() === productId && item.size === size)
    );
    cart.updatedAt = Date.now();
    await cart.save();

    res.status(200).json({ message: "Item removed from cart", productId });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
};

// Clear cart
const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
      return res.status(404).json({ error: "Cart not found" });
    }

    cart.items = [];
    cart.updatedAt = Date.now();
    await cart.save();

    res.status(200).json({ message: "Cart cleared", cart });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
};

// Add bulk items to cart
const addBulkToCart = async (req, res) => {
  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res
      .status(400)
      .json({ error: "Items array is required and cannot be empty" });
  }

  try {
    let cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
      cart = new Cart({ user: req.user.id, items: [] });
    }

    for (const item of items) {
      const { productId, size, quantity = 1 } = item;

      if (!productId || !size || quantity < 1) {
        return res
          .status(400)
          .json({
            error: "Each item must have productId, size, and quantity >= 1",
          });
      }

      const product = await Product.findById(productId);
      if (!product) {
        return res
          .status(404)
          .json({ error: `Product with ID ${productId} not found` });
      }

      const existingItem = cart.items.find(
        (cartItem) =>
          cartItem.product.toString() === productId && cartItem.size === size
      );

      if (existingItem) {
        existingItem.quantity += quantity;
      } else {
        cart.items.push({ product: productId, size, quantity });
      }
    }

    cart.updatedAt = Date.now();
    await cart.save();

    res.status(200).json({ message: "Bulk items added to cart", cart });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
};

// Update product quantity in cart
const updateCartItemQuantity = async (req, res) => {
  const { productId, size, delta } = req.body;

  if (!productId || !size || typeof delta !== "number") {
    return res
      .status(400)
      .json({ error: "Product ID, size, and delta are required" });
  }

  try {
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) {
      return res.status(404).json({ error: "Cart not found" });
    }

    const item = cart.items.find(
      (item) => item.product.toString() === productId && item.size === size
    );

    if (!item) {
      return res.status(404).json({ error: "Item not found in cart" });
    }

    item.quantity += delta;

    if (item.quantity < 1) {
      return res.status(400).json({ error: "Quantity cannot be less than 1" });
    }

    cart.updatedAt = Date.now();
    await cart.save();

    res
      .status(200)
      .json({
        message: "Cart item quantity updated",
        productId,
        quantity: item.quantity,
      });
  } catch (error) {
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
};

module.exports = {
  addToCart,
  getCart,
  removeFromCart,
  clearCart,
  addBulkToCart, // Export the new function
  updateCartItemQuantity, // Export the new function
};
