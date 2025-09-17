module.exports = function generateOtpEmail({ otp, userName }) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="font-size: 24px; color: #333;">DRIP STUDIOS</h1>
        </div>
        <h2 style="color: #333; text-align: center;">Verify Your Email Address</h2>
        <p style="color: #555; text-align: center;">Thank you for registering with DRIP STUDIOS.
        <br>Please use the OTP below to verify your email address.</p>
        <div style="text-align: center; margin: 20px 0;">
          <div style="display: inline-block; font-size: 32px; font-weight: bold; color: #4A90E2; background: #e6f0fa; padding: 12px 24px; border-radius: 6px; letter-spacing: 4px; margin-bottom: 20px;">${otp}</div>
        </div>
        <p style="color: #555; text-align: center;">If you did not request this email, please ignore it.</p>
        <p style="color: #555; text-align: center;">Best regards,<br>Team DRIP</p>
        <div style="text-align: center; margin-top: 20px; font-size: 12px; color: #999;">
          <p>DRIP STUDIOS</p>
          <p>Old Mahavir Nagar, Tilak Nagar, West Delhi, DELHI 110018</p>
          <p><a href="https://dripdrip.in" style="color: #007bff; text-decoration: none;" target="_blank">https://dripdrip.in/</a></p>
        </div>
      </div>
       `;
};
