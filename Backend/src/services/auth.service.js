const bcrypt = require("bcryptjs");
const ApiError = require("../utils/ApiError");
const env = require("../config/env");
const User = require("../models/User");
const Profile = require("../models/Profile");
const Subscription = require("../models/Subscription");
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require("../utils/tokens");

const PASSWORD_SELECT = "+passwordHash +refreshTokens";

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

async function issueTokens(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const decoded = verifyRefreshToken(refreshToken);

  await User.findByIdAndUpdate(user.id, {
    $push: {
      refreshTokens: {
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(decoded.exp * 1000),
      },
    },
  });
  return {
    accessToken,
    refreshToken,
    tokenType: "Bearer",
    accessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
    refreshExpiresIn: env.JWT_REFRESH_EXPIRES_IN,
  };
}

async function register({ name, email, password }) {
  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) throw ApiError.conflict("Email already registered");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });

  // Every account starts with one default profile and a Free plan.
  await Profile.create({
    user: user.id,
    name: name.split(" ")[0] || "Profile 1",
    maturityRating: "18+",
  });
  await Subscription.create({ user: user.id, plan: "free", status: "active" });

  const tokens = await issueTokens(user);
  return { user: publicUser(user), tokens };
}

async function login({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    PASSWORD_SELECT
  );
  if (!user) throw ApiError.unauthorized("Invalid email or password");

  const ok = await user.comparePassword(password);
  if (!ok) throw ApiError.unauthorized("Invalid email or password");

  const tokens = await issueTokens(user);
  return { user: publicUser(user), tokens };
}

async function refresh(refreshToken) {
  const decoded = verifyRefreshToken(refreshToken);
  const user = await User.findById(decoded.sub).select(PASSWORD_SELECT);
  if (!user) throw ApiError.unauthorized("User no longer exists");

  const tokenHash = hashToken(refreshToken);
  const stored = user.refreshTokens.find(
    (t) => t.tokenHash === tokenHash && t.expiresAt > new Date()
  );
  if (!stored) throw ApiError.unauthorized("Refresh token was revoked");

  // Rotation: drop the used token, mint a fresh pair.
  await User.findByIdAndUpdate(user.id, {
    $pull: { refreshTokens: { tokenHash } },
  });
  const tokens = await issueTokens(user);
  return { user: publicUser(user), tokens };
}

async function logout(userId, refreshToken) {
  await User.findByIdAndUpdate(userId, {
    $pull: { refreshTokens: { tokenHash: hashToken(refreshToken) } },
  });
}

async function me(userId) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound("User not found");
  return publicUser(user);
}

module.exports = { register, login, refresh, logout, me };
