// Dummy promotions database
const promotionsDB = [
  {
    code: "10%OFF",
    summary: "10% off on total cart value",
    description: "10% on total cart value upto ₹300",
    value_type: "percentage",
    value: 10,
    max_discount: 300,
    isActive: true,
  },
  {
    code: "500OFF",
    summary: "₹500 off on total cart value",
    description: "₹500 off on a minimum cart value of ₹1000",
    value_type: "fixed_amount",
    value: 50000, // in paise (₹500)
    isActive: true,
    reference_id: "3rvff",
    type: "offer",
  },
];

// GET promotions
const getPromotion = (req, res) => {
  const { order_id, contact, email } = req.body;

  if (!order_id || !email || !contact) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const promotions = promotionsDB
    .filter((promo) => promo.isActive)
    .map(({ code, summary, description }) => ({
      code,
      summary,
      description,
    }));


  res.json({
    promotions,
    auto_apply_promotion_codes: ["10%OFF"], // or logic-based selection
  });
};

// APPLY promotion
const applyPromotion = (req, res) => {
  const { order_id, contact, email, code } = req.body;

  if (!order_id || !email || !contact || !code) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const promo = promotionsDB.find(
    (p) => p.code === code && p.isActive === true
  );

  if (!promo) {
    return res.status(400).json({
      failure_code: "LOGIN_REQUIRED",
      failure_reason: "Promotion code has expired",
    });
  }

  const response = {
    promotion: {
      reference_id:
        promo.reference_id || "ref_" + Math.random().toString(36).substring(7),
      type: promo.type || "offer",
      code: promo.code,
      value: promo.value,
      value_type: promo.value_type,
      description: promo.description,
    },
  };

  res.json(response);
};

module.exports = {
  getPromotion,
  applyPromotion,
};
