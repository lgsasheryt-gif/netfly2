const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const Profile = require("../models/Profile");

/**
 * Resolves the active profile for profile-scoped routes.
 * Clients send "X-Profile-Id: <profileId>" (and "X-Profile-Pin: 1234" when the
 * profile is PIN-locked). If no header is sent, the account's first profile is
 * used so the API stays easy to try out.
 */
const resolveProfile = asyncHandler(async (req, _res, next) => {
  const requestedId = req.headers["x-profile-id"];

  const query = requestedId
    ? { _id: requestedId, user: req.user.id }
    : { user: req.user.id };

  const profile = await Profile.findOne(query).select("+pinHash");
  if (!profile) throw ApiError.notFound("Profile not found for this account");

  if (profile.pinHash) {
    const pin = req.headers["x-profile-pin"];
    const ok = await profile.verifyPin(pin);
    if (!ok) throw ApiError.forbidden("Profile PIN required or incorrect");
  }

  req.profile = profile;
  next();
});

module.exports = { resolveProfile };
