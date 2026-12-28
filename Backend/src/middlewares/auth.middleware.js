const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const { verifyAccessToken } = require("../utils/tokens");
const User = require("../models/User");

/** Requires "Authorization: Bearer <accessToken>" and attaches req.user. */
const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw ApiError.unauthorized("Missing access token");

  const decoded = verifyAccessToken(token);
  const user = await User.findById(decoded.sub).select("-refreshTokens");
  if (!user) throw ApiError.unauthorized("User no longer exists");

  req.user = user;
  next();
});

module.exports = { authenticate };
