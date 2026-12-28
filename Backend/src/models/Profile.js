const mongoose = require("mongoose");
const { MATURITY_RATINGS } = require("../config/constants");

const profileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 32 },
    avatarUrl: { type: String, default: "" },
    maturityRating: { type: String, enum: MATURITY_RATINGS, default: "18+" },
    language: { type: String, default: "en", maxlength: 8 },
    isKids: { type: Boolean, default: false },
    // Optional 4-digit PIN lock, hashed like a password.
    pinHash: { type: String, default: null, select: false },
  },
  { timestamps: true }
);

profileSchema.methods.verifyPin = function verifyPin(pin) {
  if (!this.pinHash) return true;
  if (!pin) return false;
  const bcrypt = require("bcryptjs");
  return bcrypt.compare(String(pin), this.pinHash);
};

module.exports = mongoose.model("Profile", profileSchema);
