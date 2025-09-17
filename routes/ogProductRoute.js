const express = require("express");
const router = express.Router();
const { getOgProduct } = require("../controllers/ogProductController"); // Adjust the path as necessary

router.get("/:name/:id", getOgProduct);

module.exports = router;
