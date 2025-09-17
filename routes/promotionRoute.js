const express = require("express");
const router = express.Router();
const {
  getPromotion,
  applyPromotion,
} = require("../controllers/promotionController");

router.post("/get", getPromotion);
router.post("/apply", applyPromotion);

module.exports = router;
