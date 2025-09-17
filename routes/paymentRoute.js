const express = require('express');
const { initiatePayment, paymentCallback } = require('../controllers/paymentController');
const router = express.Router();

// Route to initiate a payment
router.post('/initiatePayment', initiatePayment);

// Route to handle payment callbacks
router.post('/paymentCallback/:orderId', paymentCallback);

module.exports = router;
