const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { randomUUID } = require("crypto");
const env = require("../config/env");
const ApiError = require("./ApiError");

/** Access token: short lived, carries the user id and role. */
function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
}

/** Refresh token: long lived, rotated on every /auth/refresh call. */
function signRefreshToken(user) {
  return jwt.sign({ sub: user.id, jti: randomUUID() }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });
}

function verifyAccessToken(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET);
  } catch (err) {
    throw ApiError.unauthorized(
      err.name === "TokenExpiredError" ? "Access token expired" : "Invalid access token"
    );
  }
}

function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, env.JWT_REFRESH_SECRET);
  } catch {
    throw ApiError.unauthorized("Invalid or expired refresh token");
  }
}

/** Refresh tokens are stored hashed (sha256), never in plain text. */
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
};
