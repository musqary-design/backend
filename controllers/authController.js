const jwt = require("jsonwebtoken");
const User = require("../models/user");
const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");
const { createResponse } = require("../utility/responseUtil");
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const Analytics = require("../models/analytics");
const { sendEmail } = require("../utility/emailUtil");
const generateWelcomeEmail = require("../templates/welcomeTemplate");
const generateAdminSignupEmail = require("../templates/adminSignupTemplate");
const generateAdminResetPasswordEmail = require("../templates/adminResetPasswordTemplate");
const generateAdminForgotPasswordEmail = require("../templates/adminForgotPasswordTemplate");
const generateOtpEmail = require("../templates/otpTemplate");
const Otp = require("../models/otp"); // Import the OTP model

// Route to send OTP
exports.sendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return createResponse(res, 400, null, "Email is required");
    }

    const user = await User.findOne({ email });
    const otp = Math.floor(100000 + Math.random() * 900000); // Generate a 6-digit OTP

    // Delete any existing OTPs for the email

    await Otp.deleteMany({ email });

    // Save OTP to the database with a 5-minute expiration
    await Otp.create({
      email,
      otp,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    const subject = "Your OTP for Authentication";
    const userName = user ? user.name : "User";
    const html = generateOtpEmail({ otp, userName });
    await sendEmail(email, subject, html);

    createResponse(
      res,
      200,
      {
        exists: !!user,
        hasName: user ? !!user.name : false,
      },
      "OTP sent successfully"
    );
  } catch (err) {
    createResponse(res, 500, null, err.message);
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp, name } = req.body;

    if (!email || !otp) {
      return createResponse(res, 400, null, "Email and OTP are required");
    }

    const storedOtpData = await Otp?.findOne({ email });

    if (!storedOtpData) {
      return createResponse(res, 400, null, "Invalid or expired OTP");
    }

    if (storedOtpData.otp !== parseInt(otp)) {
      return createResponse(res, 400, null, "Invalid OTP");
    }

    if (storedOtpData.expiresAt < Date.now()) {
      return createResponse(res, 400, null, "Expired OTP");
    }
    // Delete all OTPs for the email after verification
    await Otp.deleteMany({ email });

    let user = await User.findOne({ email });

    if (!user) {
      if (!name) {
        return createResponse(res, 400, null, "Name is required for new users");
      }

      user = new User({
        name,
        email,
        password: "", // No password for OTP-based users
      });

      await user.save();
    } else if (!user.name && name) {
      user.name = name;
      await user.save();
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    createResponse(res, 200, { token, user }, "Authentication successful");
  } catch (err) {
    createResponse(res, 500, null, err.message);
  }
};

// Google Auth Controller
exports.googleAuth = async (req, res) => {
  try {
    const { token } = req.body;
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const { name, email, picture } = ticket.getPayload();

    let user = await User.findOne({ email });

    if (!user) {
      user = new User({
        name,
        email,
        password: "", // No password for Google users
      });
      await user.save();
      await Analytics.findOneAndUpdate(
        {},
        { $inc: { totalUsers: 1 } }, // Increment totalUsers by 1
        { upsert: true, new: true } // Create the document if it doesn't exist
      );

      const subject = "Welcome to Drip!";
      const html = generateWelcomeEmail(name);

      await sendEmail(email, subject, html);
    }

    const jwtToken = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    createResponse(
      res,
      200,
      { token: jwtToken, user: { name, email, picture } },
      "Google authentication successful"
    );
  } catch (err) {
    console.error("Error during Google authentication:", err);
    createResponse(res, 500, null, "Internal server error");
  }
};

// Google Auth Callback Controller
exports.googleCallback = (req, res) => {
  const { token, user } = req.user;
  res.redirect(
    `http://localhost:3000/dashboard?token=${token}&email=${user.email}`
  );
};

// Router for Checking the auth token and getting user info and generating a new refresh token

exports.checkAuth = async (req, res) => {
  try {
    const token = req.headers.authorization.split(" ")[1];
    if (!token) {
      return createResponse(res, 401, null, "Unauthorized");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return createResponse(res, 404, null, "User not found");
    }

    const newToken = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    createResponse(
      res,
      200,
      { token: newToken, user },
      "Token verified successfully"
    );
  } catch (err) {
    createResponse(res, 500, null, err.message);
  }
};

exports.adminLogin = async (req, res) => {
  try {
    const { identifier, password } = req.body; // identifier can be email or phone number
    if (!identifier || !password) {
      return createResponse(
        res,
        400,
        null,
        "Please provide email/phone and password"
      );
    }

    const isEmail = identifier.includes("@");
    const user = await User.findOne(
      isEmail ? { email: identifier } : { phone: identifier }
    );

    if (!user) {
      return createResponse(res, 400, null, "User not found");
    }

    if (user.role !== "admin") {
      return createResponse(
        res,
        403,
        null,
        "Unauthorized access Only admins can log in"
      );
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return createResponse(res, 400, null, "Invalid credentials");
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    createResponse(res, 200, { token, user }, "Login successful");
  } catch (err) {
    createResponse(res, 500, null, err.message);
  }
};

exports.checkAdminAuth = async (req, res) => {
  try {
    const token = req.headers.authorization.split(" ")[1];
    if (!token) {
      return createResponse(res, 401, null, "Unauthorized");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return createResponse(res, 404, null, "User not found");
    }

    if (user.role !== "admin") {
      return createResponse(
        res,
        403,
        null,
        "Unauthorized access Only admins can log in"
      );
    }

    const newToken = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    createResponse(
      res,
      200,
      { token: newToken, user },
      "Token verified successfully"
    );
  } catch (err) {
    createResponse(res, 500, null, err.message);
  }
};

// admin signup

exports.adminSignup = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return createResponse(res, 400, null, "Please provide all fields");
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return createResponse(res, 400, null, "User already exists");
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: "admin",
    });

    const subject = "Welcome to SnugBug Admin Panel";
    const html = generateAdminSignupEmail(name);
    await sendEmail(email, subject, html);


    await user.save();
    createResponse(res, 201, user, "Admin created successfully");
  } catch (err) {
    createResponse(res, 500, null, err.message);
  }
};


// admin forgot password email send
exports.adminForgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return createResponse(res, 400, null, "Email is required");
    }

    const user = await User.findOne({ email });
    if (!user) {
      return createResponse(res, 404, null, "User not found");
    }
    if (user.role != "admin") {
      return createResponse(
        res,
        403,
        null,
        "Unauthorized access Only admins can reset password"
      );
    }
    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );
    const resetLink = `${process.env.ADMIN_URL}/reset-password?token=${token}`;
    const subject = "Password Reset Request";
    const html = generateAdminForgotPasswordEmail(resetLink);
    await sendEmail(email, subject, html);
    createResponse(res, 200, null, "Password reset link sent to your email");
  }
  catch (err) {
    createResponse(res, 500, null, err.message);
  }
}

// admin reset password
exports.adminResetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return createResponse(res, 400, null, "Token and new password are required");
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return createResponse(res, 400, null, "Invalid or expired token");
    }

    const user = await User.findById(decoded.id);
    if (!user || user.role !== "admin") {
      return createResponse(res, 404, null, "User not found or unauthorized");
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    const subject = "Password Reset Successful";
    const html = generateAdminResetPasswordEmail(user.name);
    await sendEmail(user.email, subject, html);

    createResponse(res, 200, null, "Password reset successfully");
  } catch (err) {
    createResponse(res, 500, null, err.message);
  }
}
