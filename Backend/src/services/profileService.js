const Profile  = require("../models/Profile");
const ApiError = require("../utils/ApiError");
const bcrypt   = require("bcryptjs");
const { MAX_PROFILES_PER_ACCOUNT } = require("../config/constants");

const getProfiles = (userId) =>
  Profile.find({ user: userId }).select("-pin");

const createProfile = async (userId, data) => {
  const count = await Profile.countDocuments({ user: userId });
  if (count >= MAX_PROFILES_PER_ACCOUNT) {
    throw ApiError.badRequest(`Maximum ${MAX_PROFILES_PER_ACCOUNT} profiles allowed`);
  }
  return Profile.create({ user: userId, ...data });
};

const updateProfile = async (userId, profileId, data) => {
  const profile = await Profile.findOne({ _id: profileId, user: userId });
  if (!profile) throw ApiError.notFound("Profile not found");

  // Handle PIN update separately
  if (data.pin) {
    profile.pin        = await bcrypt.hash(data.pin, 10);
    profile.isPinLocked = true;
    delete data.pin;
  }

  Object.assign(profile, data);
  return profile.save();
};

const deleteProfile = async (userId, profileId) => {
  const profile = await Profile.findOneAndDelete({ _id: profileId, user: userId });
  if (!profile) throw ApiError.notFound("Profile not found");
};

const verifyPin = async (userId, profileId, pin) => {
  const profile = await Profile.findOne({ _id: profileId, user: userId }).select("+pin");
  if (!profile) throw ApiError.notFound("Profile not found");
  if (!profile.isPinLocked) return true;
  const match = await bcrypt.compare(pin, profile.pin);
  if (!match) throw ApiError.unauthorized("Incorrect PIN");
  return true;
};

module.exports = { getProfiles, createProfile, updateProfile, deleteProfile, verifyPin };
