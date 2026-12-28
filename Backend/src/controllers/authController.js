const authService  = require("../services/authService");
const asyncHandler = require("../utils/asyncHandler");
const ApiResponse  = require("../utils/ApiResponse");
const { REFRESH_TOKEN_COOKIE } = require("../config/constants");
const { NODE_ENV }  = require("../config/env");

const cookieOpts = {
  httpOnly: true,
  secure:   NODE_ENV === "production",
  sameSite: "strict",
  maxAge:   30 * 24 * 60 * 60 * 1000,  // 30 days
};

exports.register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.cookie(REFRESH_TOKEN_COOKIE, result.refreshToken, cookieOpts);
  ApiResponse.created(res, "Account created", {
    user: result.user, accessToken: result.accessToken,
  });
});

exports.login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.cookie(REFRESH_TOKEN_COOKIE, result.refreshToken, cookieOpts);
  ApiResponse.ok(res, "Login successful", {
    user: result.user, accessToken: result.accessToken,
  });
});

exports.refreshToken = asyncHandler(async (req, res) => {
  const token  = req.cookies[REFRESH_TOKEN_COOKIE];
  const result = await authService.refresh(token);
  res.cookie(REFRESH_TOKEN_COOKIE, result.refreshToken, cookieOpts);
  ApiResponse.ok(res, "Token refreshed", { accessToken: result.accessToken });
});

exports.logout = asyncHandler(async (req, res) => {
  await authService.logout(req.user._id);
  res.clearCookie(REFRESH_TOKEN_COOKIE);
  ApiResponse.ok(res, "Logged out successfully");
});

exports.getMe = asyncHandler(async (req, res) => {
  ApiResponse.ok(res, "Current user", req.user);
});
