const crypto = require("crypto");
const env = require("../config/env");
const ApiError = require("./ApiError");

/**
 * Short-lived HMAC-signed playback grants. The client first calls
 * POST /api/v1/stream/:contentId to get stream metadata plus a signed URL,
 * then plays from that URL (or its redirect target) until it expires.
 */
function createStreamToken({ contentId, profileId, season, episode }) {
  const payload = { contentId, profileId, season, episode };
  const exp = Math.floor(Date.now() / 1000) + env.STREAM_URL_TTL_SECONDS;
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", env.STREAM_SECRET)
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

function verifyStreamToken(token) {
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig) throw ApiError.unauthorized("Malformed stream token");

  const expected = crypto
    .createHmac("sha256", env.STREAM_SECRET)
    .update(body)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw ApiError.unauthorized("Invalid stream token signature");
  }

  const decoded = JSON.parse(Buffer.from(body, "base64url").toString());
  if (decoded.exp * 1000 < Date.now()) {
    throw ApiError.unauthorized("Stream token expired");
  }
  return decoded;
}

module.exports = { createStreamToken, verifyStreamToken };
