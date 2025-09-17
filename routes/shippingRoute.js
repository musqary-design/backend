const express = require("express");
const router = express.Router();
const { getShippingInfo } = require("../controllers/shippingInfo");

router.post("/", getShippingInfo);

module.exports = router;
