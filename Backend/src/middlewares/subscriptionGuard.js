const asyncHandler  = require("../utils/asyncHandler");
const ApiError      = require("../utils/ApiError");
const Subscription  = require("../models/Subscription");
const { PLANS }     = require("../config/constants");

/**
 * Checks that the logged-in user has an active subscription.
 * Usage: subscriptionGuard("standard", "premium")
 * No args = any active subscription (including free).
 */
const subscriptionGuard = (...requiredPlans) =>
  asyncHandler(async (req, res, next) => {
    const sub = await Subscription.findOne({ user: req.user._id });

    if (!sub || !sub.isActive) {
      throw ApiError.forbidden("Active subscription required");
    }

    if (requiredPlans.length && !requiredPlans.includes(sub.plan)) {
      throw ApiError.forbidden(
        `This feature requires a ${requiredPlans.join(" or ")} plan`
      );
    }

    req.subscription = sub;
    next();
  });

module.exports = { subscriptionGuard };
