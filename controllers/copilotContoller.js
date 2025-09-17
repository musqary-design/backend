const Order = require("../models/order");
const { createResponse } = require("../utility/responseUtil");

const getOrderStatus = async (req, res) => {
  try {
    const { transactionId } = req.body;

    // Find the order by transactionId
    const order = await Order.findOne({ transactionId });
    if (!order) {
      return createResponse(res, 404, null, "Order not found");
    }

    // Check if tracking ID exists
    if (order.trackingId) {
      return createResponse(
        res,
        200,
        {
          status: order.status,
          trackingId: order.trackingId,
          trackingDetails: {
            deliveryServiceName: order.deliveryServiceName,
            deliveryServiceUrl: order.deliveryServiceUrl,
          },
        },
        `Your order is shipped. Your tracking ID is ${order.trackingId}. You can track your order using ${order.deliveryServiceName} at ${order.deliveryServiceUrl}.`
      );
    } else {
      return createResponse(
        res,
        200,
        { status: order.status },
        `Your order status is ${order.status}. We will notify you through email once it is shipped.`
      );
    }
  } catch (error) {
    console.error("Get Order Status Error:", error);
    return createResponse(res, 500, null, "Failed to fetch order status");
  }
};

module.exports = { getOrderStatus };
