const mongoose = require("mongoose");
const { PLANS, SUBSCRIPTION_STATUSES } = require("../config/constants");

const subscriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    plan: { type: String, enum: Object.keys(PLANS), default: "free" },
    status: { type: String, enum: SUBSCRIPTION_STATUSES, default: "active" },
    currentPeriodEnd: { type: Date, default: null }, // null => no expiry yet
  },
  { timestamps: true }
);

module.exports = mongoose.model("Subscription", subscriptionSchema);
