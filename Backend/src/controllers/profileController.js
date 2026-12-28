const svc          = require("../services/profileService");
const asyncHandler = require("../utils/asyncHandler");
const ApiResponse  = require("../utils/ApiResponse");

exports.getAll    = asyncHandler(async (req, res) => {
  const profiles = await svc.getProfiles(req.user._id);
  ApiResponse.ok(res, "Profiles fetched", profiles);
});

exports.create    = asyncHandler(async (req, res) => {
  const profile = await svc.createProfile(req.user._id, req.body);
  ApiResponse.created(res, "Profile created", profile);
});

exports.update    = asyncHandler(async (req, res) => {
  const profile = await svc.updateProfile(req.user._id, req.params.id, req.body);
  ApiResponse.ok(res, "Profile updated", profile);
});

exports.remove    = asyncHandler(async (req, res) => {
  await svc.deleteProfile(req.user._id, req.params.id);
  ApiResponse.noContent(res);
});

exports.verifyPin = asyncHandler(async (req, res) => {
  await svc.verifyPin(req.user._id, req.params.id, req.body.pin);
  ApiResponse.ok(res, "PIN verified");
});
