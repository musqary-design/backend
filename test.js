const Razorpay = require("razorpay");

const instance = new Razorpay({
  key_id: "rzp_test_Oxnm5O1jVYNGv4", // Replace properly
  key_secret: "FBTF68McCQGhO2myZZ2NsccS",
});

(async () => {
  try {
    const order = await instance.orders.create({
      amount: 50000, // Rs.500
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });

    console.log("ORDER CREATED:", order);
  } catch (error) {
    console.error("ORDER ERROR:", error);
  }
})();
