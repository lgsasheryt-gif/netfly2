const asyncHandler = require("../utils/asyncHandler");
const ApiError     = require("../utils/ApiError");
const { verifyAccessToken } = require("../utils/tokenHelper");
const User = require("../models/User");

// Require a valid JWT access token
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw ApiError.unauthorized("No token provided");
  }

  const token   = header.split(" ")[1];
  const decoded = verifyAccessToken(token);  // throws if invalid/expired

  const user = await User.findById(decoded.id).select("-password -refreshToken");
  if (!user || !user.isActive) throw ApiError.unauthorized("User not found or deactivated");

  req.user = user;
  next();
});

module.exports = { protect };
