// /api/create-order
const Razorpay = require("razorpay");

const razorpay = new Razorpay({
  key_id: process.env.KEY_ID,
  key_secret: process.env.KEY_SECRET,
});

app.post("/api/create-order", async (req, res) => {
  const { amount } = req.body;

  const order = await razorpay.orders.create({
    amount, // in paise
    currency: "INR",
    receipt: "rcpt_" + new Date().getTime(),
    notes: {
      shipping_address: "Will be collected by Razorpay Magic Checkout",
    },
  });

  res.json(order);
});
