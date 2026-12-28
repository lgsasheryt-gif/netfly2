const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const profileService = require("../services/profile.service");

const list = asyncHandler(async (req, res) => {
  const profiles = await profileService.listProfiles(req.user.id);
  ApiResponse.success(res, { data: profiles });
});

const create = asyncHandler(async (req, res) => {
  const profile = await profileService.createProfile(req.user.id, req.body);
  ApiResponse.success(res, { data: profile, message: "Profile created", status: 201 });
});

const update = asyncHandler(async (req, res) => {
  const profile = await profileService.updateProfile(req.user.id, req.params.profileId, req.body);
  ApiResponse.success(res, { data: profile, message: "Profile updated" });
});

const remove = asyncHandler(async (req, res) => {
  await profileService.deleteProfile(req.user.id, req.params.profileId);
  ApiResponse.success(res, { message: "Profile deleted" });
});

module.exports = { list, create, update, remove };
