const express = require("express");
const { getOrderStatus } = require("../controllers/copilotContoller");
const router = express.Router();

router.post("/get-order-status", getOrderStatus);

module.exports = router;
