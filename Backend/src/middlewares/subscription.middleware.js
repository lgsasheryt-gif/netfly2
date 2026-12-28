const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const Subscription = require("../models/Subscription");
const { PLANS } = require("../config/constants");

/** Loads req.subscription and rejects expired/canceled plans. */
const requireActiveSubscription = asyncHandler(async (req, _res, next) => {
  const subscription = await Subscription.findOne({ user: req.user.id });
  if (!subscription || subscription.status !== "active") {
    throw ApiError.forbidden("No active subscription. Upgrade your plan first.");
  }
  if (
    subscription.currentPeriodEnd &&
    subscription.currentPeriodEnd < new Date()
  ) {
    throw ApiError.forbidden("Subscription period has expired");
  }
  req.subscription = subscription;
  next();
});

/** Usage: requirePlan("standard", "premium") */
const requirePlan = (...plans) => (req, _res, next) => {
  const plan = req.subscription ? req.subscription.plan : null;
  if (!plan || !plans.includes(plan)) {
    throw ApiError.forbidden(
      `This feature requires one of the plans: ${plans.join(", ")}`
    );
  }
  next();
};

const planCanStream = (req, _res, next) => {
  const plan = req.subscription ? req.subscription.plan : null;
  if (!plan || !PLANS[plan].canStream) {
    throw ApiError.forbidden("Your plan does not include streaming. Upgrade to Standard or Premium.");
  }
  next();
};

module.exports = { requireActiveSubscription, requirePlan, planCanStream };
