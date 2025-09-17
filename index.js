const express = require("express");
const connectDB = require("./config/db");
require("dotenv").config();
const cors = require("cors");
const mongoose = require("mongoose");
const passport = require("passport");
const session = require("express-session");
require("./config/passport");
const multer = require("multer");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { singleUpload, uploadFile } = require("./controllers/uploadController");
const SinleImage = require("./models/singleImage");
const Analytics = require("./models/analytics");
const authRoute = require("./routes/authRoute");
const uploadRoutes = require("./routes/uploadroute");
const productRoute = require("./routes/productRoute");
const analyticsRoutes = require("./routes/analyticsRoutes");
const categoryRoute = require("./routes/categoryRoute");
const tagRoute = require("./routes/tagRoute");
const paymentRoutes = require("./routes/paymentRoute");
const cartRoute = require("./routes/cartRoute");
const addressRoute = require("./routes/addressRoute");
const orderRoute = require("./routes/orderRoute");
const abandonedCartRoute = require("./routes/abandonedCart");
const feedRoute = require("./routes/feedRoute"); // or wherever you put it
const trafficRoute = require("./routes/trafficRoute");
const userRoute = require("./routes/userRoute");
const collaboRoute = require("./routes/collaboRoutes"); // or wherever you put it
const razorpayPaymentRoute = require("./routes/razorPayPayRoute"); // or wherever you put it
const shippingRoute = require("./routes/shippingRoute"); // or wherever you put it
const promotionRoute = require("./routes/promotionRoute"); // or wherever you put it
const ogProducts = require("./routes/ogProductRoute"); // or wherever you put it
const returnRefundRoute = require("./routes/returnRefundRoute"); // or wherever you put it
const copilotRoute = require("./routes/copilotRoute"); // or wherever you put it
const lookBookRoute = require("./routes/lookBookRoutes"); // or wherever you put it
const specialFramesRoute = require("./routes/specialFramesRoutes"); // or wherever you put it
const contactUsRoute = require("./routes/contactUsRoutes"); // or wherever you put it
const paymentQueryRoute = require("./routes/paymentQueryRoutes"); // or wherever you put it
const comboRoute = require("./routes/comboRoute"); // or wherever you put it
const whatsappRoute = require("./routes/whatsappRoute"); // or wherever you put it
const reviewRoute = require("./routes/reviewRoute"); // or wherever you put it
const { setupAnalyticsCron } = require("./utility/cronJobs");
const app = express();

//! Connect to the database
connectDB();

// Configure Multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Initialize S3 Client
const s3 = new S3Client({
  region: "auto",
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

app.use(
  cors({
    origin: "*", // You can restrict this to Razorpay IPs or domains for production
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true })); // Add this line
app.use(
  session({
    secret: process.env.JWT_SECRET,
    resave: false,
    saveUninitialized: true,
  })
);
app.use(passport.initialize());
app.use(passport.session());
app.get("/", (req, res) => {
  res.send("DRIP API is running...");
});
app.use("/api/auth", authRoute);
app.use("/api/add-product", uploadRoutes);
app.use("/api/product", productRoute);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/category", categoryRoute);
app.use("/api/tag", tagRoute);
app.use("/api/pay", paymentRoutes);
app.use("/api/cart", cartRoute);
app.use("/api/address", addressRoute);
app.use("/api/orders", orderRoute);
app.use("/api/abandoned-carts", abandonedCartRoute);
app.use("/feed-route", feedRoute);
app.use("/api/traffic", trafficRoute);
app.use("/api/user", userRoute);
app.use("/api/collabos", collaboRoute); // or wherever you put it
app.use("/api/razorpay", razorpayPaymentRoute); // or wherever you put it
app.use("/api/shipping-info", shippingRoute); // or wherever you put it
app.use("/api/promotions", promotionRoute); // or wherever you put it
app.use("/api/support", returnRefundRoute); // or wherever you put it
app.use("/api/copilot", copilotRoute); // or wherever you put it
app.use("/api/lookbooks", lookBookRoute); // or wherever you put it
app.use("/api/special-frames", specialFramesRoute); // or wherever you put it
app.use("/api/contact-us", contactUsRoute); // or wherever you put it
app.use("/api/payment-query", paymentQueryRoute); // or wherever you put it
app.use("/api/combo", comboRoute); // or wherever you put it
app.use("/api/whatsapp", whatsappRoute); // or wherever you put it
app.use("/api/review", reviewRoute); // or wherever you put it

app.use("/og", ogProducts); // or wherever you put it
app.post("/api/upload-single-image", singleUpload, async (req, res) => {
  try {
    const fileUrl = await uploadFile(req.file); // Pass the uploaded file to uploadFile
    const newImage = new SinleImage({ url: fileUrl });
    await newImage.save(); // Save the image URL to the database

    // update analytics
    await Analytics.findOneAndUpdate(
      {},
      { $inc: { totalImages: imageUrls.length } }
    );

    res.status(200).json({ success: true, fileUrl });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

const PORT = process.env.PORT || 5000;

// Setup analytics cron jobs

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);

  // Setup analytics cron job
  setupAnalyticsCron();
});
