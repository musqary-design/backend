const express = require("express");
const passport = require("passport");
const authController = require("../controllers/authController");

const router = express.Router();

// Signup Route
router.post("/send-otp", authController.sendOtp);

// Login Route
router.post("/verify-otp", authController.verifyOtp);

// Google Auth Route
router.post("/google", authController.googleAuth);

// Google Auth Callback
router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/" }),
  authController.googleCallback
);

router.post("/check-auth", authController.checkAuth);

//* Admin Signup Route
router.post("/admin/signup", authController.adminSignup);
//* Admin Login Route
router.post("/admin/login", authController.adminLogin);
//* Admin Check Auth Route
router.post("/admin/check-auth", authController.checkAdminAuth);
//* Admin Reset Password Route
// * Admin request email for password reset
router.post("/admin/request-email", authController.adminForgotPassword);
//* Admin Reset Password Route
router.post("/admin/change-password", authController.adminResetPassword);


module.exports = router;
