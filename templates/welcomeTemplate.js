module.exports = function generateWelcomeEmail(name) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="font-size: 24px; color: #333;">DRIP STUDIOS</h1>
        </div>
        <h2 style="color: #333; text-align: center;">Welcome to Drip Studios, ${name}!</h2>
        <p style="color: #555; text-align: center;">We're excited to have you on board. Drip is built to help you thrive with a simple and rewarding experience.</p>
        <p style="color: #555; text-align: center;">Let’s get started!</p>
        <div style="text-align: center; margin: 20px 0;">
          <a href="${process.env.FRONTEND_URL}/shop-all" style="display: inline-block; font-size: 16px; font-weight: bold; color: #ffffff; background-color: #000000; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Start Shopping</a>
        </div>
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