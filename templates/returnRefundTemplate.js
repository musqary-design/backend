module.exports = function generateReturnRefundConfirmationEmail({
  name,
  type,
  orderId,
}) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="font-size: 24px; color: #333;">DRIP STUDIOS</h1>
        </div>
        <h2 style="color: #333; text-align: center;">${type} Request Submitted</h2>
        <p style="color: #555; text-align: center;">Hello ${name},</p>
        <p style="color: #555; text-align: center;">We have received your ${type.toLowerCase()} request for Order ID: <strong>${orderId}</strong>.</p>
        <p style="color: #555; text-align: center;">Our team will review your request and get back to you shortly. Thank you for your patience.</p>
        <div style="text-align: center; margin: 20px 0;">
          <a href="${
            process.env.FRONTEND_URL
          }/support" style="display: inline-block; padding: 10px 20px; background-color: #4A90E2; color: #fff; text-decoration: none; border-radius: 5px;">Contact Support</a>
        </div>
        <p style="color: #555; text-align: center;">Thank you for choosing Drip Studios!</p>
        <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #999;">
          <p>&copy; 2024 Drip Studios. All rights reserved.</p>
        </div>
    </div>
  `;
};
