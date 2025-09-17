const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
  email: { type: String }, // User email for order confirmation
  products: [
    {
      product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
      }, // Reference to Product
      name: { type: String, required: true },
      size: { type: String }, // Size of the product
      color: { type: String }, // Selected color
      image: { type: String }, // Image URL of the product
      quantity: { type: Number, required: true, min: 1 }, // Quantity of the product
      price: { type: Number, required: true }, // Price at purchase time
    },
  ],
  totalAmount: { type: Number, required: true }, // Total Order Price
  status: {
    type: String,
    enum: [
      "Pending",
      "Processing",
      "Shipped",
      "Out for Delivery",
      "Delivered",
      "Cancelled",
      "Refunded",
    ],
    default: "Pending",
  },
  paymentStatus: {
    type: String,
    enum: ["Pending", "Completed", "Failed", "Refunded"],
    default: "Pending",
  },
  paymentMethod: {
    type: String,
    enum: ["COD", "RAZORPAY", "PREPAID"],
  },
  shippingAddress: {
    fullName: { type: String },
    locality: { type: String },
    street: { type: String },
    landmark: { type: String },
    city: { type: String },
    state: { type: String },
    zipCode: { type: String },
    country: { type: String },
    phoneNumber: { type: String },
    alternatePhoneNumber: { type: String },
  },
  transactionId: { type: String }, // To store Payment Gateway transaction ID
  razorpayTransactionId: { type: String }, // To store Razorpay transaction ID
  orderNotes: { type: String },
  deliveredAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  referal: { type: String }, 
  receipt: { type: String }, 
  coupon: { type: String },
  trackingId: { type: String }, 
  deliveryServiceUrl: { type: String }, 
  deliveryServiceName: { type: String }, 
  insta_handle: { type: String }, 
  couponCode: { type: String }, 
  couponDiscount: { type: Number }, 
  utmParams: {
    Source: { type: String },
    Placement: { type: String },
    CampaignName: { type: String },
    AdSetName: { type: String },
    AdName: { type: String },
    CampaignID: { type: String },
    Term: { type: String },
    Fbclid: { type: String },
  },
  checkoutLeft: {
    type: Boolean,
    default: false,
  },
  amountPaid: { type: Number }, // To store the amount paid by the user
  preBook: {
    type: Boolean,
    default: false,
  },
  comboOrder: {
    type: Boolean,
    default: false,
  },
  isPrepaidOnly: {
    type: Boolean,
    default: false, // Indicates if the order is prepaid
  },
  whatsAppConfirmation: {
    type: Boolean,
    default: false, // Indicates if the order was confirmed via WhatsApp
  },
  orderListed: {
    type: Boolean,
    default: false, // Indicates if the order is being tracked
  },
  orderShipped: {
    type: Boolean,
    default: false, // Indicates if the order has been shipped
  },
  orderDelivered: {
    type: Boolean,
    default: false, // Indicates if the order has been delivered
  },
});

module.exports = mongoose.model("Order", orderSchema);
