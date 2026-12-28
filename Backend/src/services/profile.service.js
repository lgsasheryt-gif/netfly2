const bcrypt = require("bcryptjs");
const ApiError = require("../utils/ApiError");
const Profile = require("../models/Profile");
const Subscription = require("../models/Subscription");
const {
  MAX_PROFILES_PER_ACCOUNT,
  MATURITY_RATINGS,
  PLANS,
} = require("../config/constants");

async function assertProfileQuota(userId) {
  const subscription = await Subscription.findOne({ user: userId });
  const hasActivePlan =
    subscription &&
    subscription.status === "active" &&
    (!subscription.currentPeriodEnd || subscription.currentPeriodEnd >= new Date());
  const plan = hasActivePlan ? PLANS[subscription.plan] : PLANS.free;
  const maxProfiles = Math.min(plan.maxProfiles, MAX_PROFILES_PER_ACCOUNT);
  const count = await Profile.countDocuments({ user: userId });
  if (count >= maxProfiles) {
    throw ApiError.badRequest(
      `Profile limit reached (max ${maxProfiles} for the ${plan.name} plan)`
    );
  }
}

async function listProfiles(userId) {
  return Profile.find({ user: userId }).sort({ createdAt: 1 });
}

async function createProfile(userId, payload) {
  await assertProfileQuota(userId);

  if (payload.maturityRating && !MATURITY_RATINGS.includes(payload.maturityRating)) {
    throw ApiError.badRequest("Invalid maturity rating");
  }

  const profile = await Profile.create({
    user: userId,
    name: payload.name,
    avatarUrl: payload.avatarUrl || "",
    maturityRating: payload.maturityRating || "18+",
    language: payload.language || "en",
    isKids: Boolean(payload.isKids),
    pinHash: payload.pin ? await bcrypt.hash(String(payload.pin), 8) : null,
  });

  const { pinHash, ...rest } = profile.toObject();
  return { ...rest, hasPin: Boolean(pinHash) };
}

async function updateProfile(userId, profileId, patch) {
  const profile = await Profile.findOne({ _id: profileId, user: userId }).select(
    "+pinHash"
  );
  if (!profile) throw ApiError.notFound("Profile not found");

  const allowed = ["name", "avatarUrl", "maturityRating", "language", "isKids"];
  for (const key of allowed) {
    if (patch[key] !== undefined) profile[key] = patch[key];
  }
  if (patch.pin !== undefined) {
    profile.pinHash = patch.pin ? await bcrypt.hash(String(patch.pin), 8) : null;
  }
  await profile.save();

  const { pinHash, ...rest } = profile.toObject();
  return { ...rest, hasPin: Boolean(pinHash) };
}

async function deleteProfile(userId, profileId) {
  const remaining = await Profile.countDocuments({ user: userId });
  if (remaining <= 1) {
    throw ApiError.badRequest("An account must keep at least one profile");
  }
  const deleted = await Profile.findOneAndDelete({ _id: profileId, user: userId });
  if (!deleted) throw ApiError.notFound("Profile not found");
}

module.exports = {
  listProfiles,
  createProfile,
  updateProfile,
  deleteProfile,
};
