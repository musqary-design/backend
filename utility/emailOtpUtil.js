const nodemailer = require("nodemailer");

const sendOtpEmail = async (to, subject, text, html) => {
  try {
    const transporter = nodemailer.createTransport({
      host: "smtp-relay.brevo.com", // Brevo SMTP
      port: 587,
      secure: false, // TLS
      auth: {
        user: process.env.BREVO_USER, // Your Brevo email
        pass: process.env.BREVO_SMTP_KEY, // Your SMTP API Key from Brevo
      },
      pool: true,
      maxConnections: 1,
      rateLimit: 5,
      socketTimeout: 5000,
    });

    const mailOptions = {
      from: `"DRIP STUDIOS" <${process.env.BREVO_USER}>`, // Branded sender name
      to,
      subject,
      text,
      html,
      replyTo: process.env.BREVO_USER,
    };

    const info = await transporter.sendMail(mailOptions);
    return info;
  } catch (error) {
    throw error;
  }
};

module.exports = { sendOtpEmail };
