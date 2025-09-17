const express = require('express');
const { uploadFile, singleUpload } = require('../controllers/uploadController');
const { verifyAdmin } = require('../middleware/authmiddleware');
const router = express.Router();

router.post('/upload-product-image', verifyAdmin, singleUpload, uploadFile);

module.exports = router;
