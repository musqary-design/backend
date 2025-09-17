const jwt = require("jsonwebtoken");
const { createResponse } = require("../utility/responseUtil");

const verifyAdmin = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return createResponse(res, 401, null, "Unauthorized: No token provided");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== "admin") {
      return createResponse(res, 403, null, "Forbidden: Admin access required");
    }

    req.user = decoded; // Attach decoded user info to the request
    next();
  } catch (err) {
    createResponse(res, 401, null, "Unauthorized: Invalid token");
  }
};

const verifyToken = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return createResponse(res, 401, null, "Unauthorized: No token provided");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.id) {
      return createResponse(res, 401, null, "Unauthorized: Invalid token payload");
    }

    req.user = decoded; // Attach decoded user info to the request
    next();
  } catch (err) {
    createResponse(res, 401, null, "Unauthorized: Invalid token");
  }
};

module.exports = { verifyAdmin ,verifyToken};
