const express = require('express');
const router = express.Router();
const {
  createAddress,
  getAddresses,
  getAddressById,
  updateAddress,
  deleteAddress,
} = require('../controllers/adressController');
const { verifyToken } = require('../middleware/authmiddleware');

// Create a new address
router.post('/', verifyToken, createAddress);

// Get all addresses
router.get('/',verifyToken, getAddresses);

// Get a single address by ID
router.get('/:id', verifyToken, getAddressById);

// Update an address by ID
router.put('/:id',  verifyToken, updateAddress);

// Delete an address by ID
router.delete('/:id', verifyToken, deleteAddress);

module.exports = router;