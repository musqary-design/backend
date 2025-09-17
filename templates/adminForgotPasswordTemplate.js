module.exports = function generateAdminForgotPasswordEmail(resetLink) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; background-color: #ffffff;">
       <img src="https://pub-047aa9653e2346718393f69be234faf1.r2.dev/IMG_3936.png" alt="SnugBug Logo" style="display: block; margin: 0 auto 20px; width: 150px; height: auto; background-color: #FFF; padding: 10px; border-radius: 8px;">
        <h2 style="color: #333; text-align: center;">Password Reset Request</h2>
        <p style="color: #555; text-align: center;">We received a request to reset your password. Click the link below to proceed:</p>
        <div style="text-align: center; margin: 20px 0;">
          <a href="${resetLink}" style="display: inline-block; font-size: 16px; font-weight: bold; color: #ffffff; background-color: #007bff; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Reset Password</a>
        </div>
        <p style="color: #555; text-align: center;">If you did not request this, please ignore this email.</p>
        <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #999;">
          <p>&copy; 2024 SnugBug. All rights reserved.</p>
        </div>
    </div>
  `;
};
