const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const authService = require("../services/auth.service");

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  ApiResponse.success(res, { data: result, message: "Registered successfully", status: 201 });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  ApiResponse.success(res, { data: result, message: "Logged in successfully" });
});

const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refresh(req.body.refreshToken);
  ApiResponse.success(res, { data: result, message: "Tokens refreshed" });
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.user.id, req.body.refreshToken);
  ApiResponse.success(res, { message: "Logged out" });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.me(req.user.id);
  ApiResponse.success(res, { data: user });
});

module.exports = { register, login, refresh, logout, me };
