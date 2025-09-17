const express = require('express');
const { addToCart, getCart, removeFromCart, clearCart, addBulkToCart,updateCartItemQuantity } = require('../controllers/cartController');
const { verifyToken } = require('../middleware/authmiddleware'); // Assuming you have an auth middleware

const router = express.Router();

// Add item to cart
router.post('/add', verifyToken, addToCart);

// Get cart items
router.get('/', verifyToken, getCart);

// Remove item from cart
router.delete('/remove', verifyToken, removeFromCart);

// Clear cart
router.delete('/clear', verifyToken, clearCart);

// Add bulk items to cart
router.post('/bulk-add', verifyToken, addBulkToCart);

// Update cart item quantity
router.put('/update-quantity', verifyToken, updateCartItemQuantity);

module.exports = router;