module.exports = function generateTrackingIdEmail(
  name,
  trackingId,
  deliveryServiceName,
  deliveryServiceUrl
) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="font-size: 24px; color: #333;">DRIP STUDIOS</h1>
        </div>
        <h2 style="color: #333; text-align: center;">Thank You for Your Order, ${name}!</h2>
        <p style="color: #555; text-align: center;">We’re excited to let you know that your order is on its way. Below are the details of your shipment:</p>
        <p style="color: #555; text-align: center;"><strong>Tracking ID (AWB):</strong> ${trackingId}</p>
        <p style="color: #555; text-align: center;"><strong>Delivery Service:</strong> ${deliveryServiceName}</p>
        <p style="color: #555; text-align: center;">You can track your order using the link below:</p>
        <div style="text-align: center; margin: 20px 0;">
          <a href="${deliveryServiceUrl}" style="display: inline-block; font-size: 16px; font-weight: bold; color: #ffffff; background-color: #000000; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Track Your Order</a>
        </div>
        <p style="color: #555; text-align: center;">If you have any questions or need further assistance, feel free to reach out to our support team.</p>
        <p style="color: #555; text-align: center;">Thank you for choosing Drip Studios!</p>
        <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #999;">
          <p>&copy; 2024 Drip Studios. All rights reserved.</p>
          <p>
            <a href="${process.env.FRONTEND_URL}/contact-us" style="color: #007bff; text-decoration: none;">Support</a> |
            <a href="${process.env.FRONTEND_URL}/terms-and-conditions" style="color: #007bff; text-decoration: none;">Terms & Conditions</a>
          </p>
        </div>
    </div>
  `;
};