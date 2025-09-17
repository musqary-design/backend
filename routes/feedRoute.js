const express = require('express');
const router = express.Router();
const axios = require('axios'); // To call your own API
const generateProductFeed = require('../utility/generateProductFeed'); // adjust path accordingly

router.get('/product-feed.xml', async (req, res) => {
  try {
     const category = req.query.category || 'dripcult';
     const limit = 200; // Default limit to 100 if not provided 
    const response = await axios.get(`https://api.dripdrip.in/api/product/get-product-category-meta/${category}?limit=${limit}`);
    const products = response.data.data.products;


    const xml = generateProductFeed(products);

    res.set('Content-Type', 'application/xml');
    res.send(xml);
  } catch (error) {
    console.error('Error generating feed:', error);
    res.status(500).send('Error generating product feed.');
  }
});

module.exports = router;
