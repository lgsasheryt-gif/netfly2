const ApiError = require("../utils/ApiError");
const Subscription = require("../models/Subscription");
const { PLANS } = require("../config/constants");

async function getMine(userId) {
  let subscription = await Subscription.findOne({ user: userId });
  if (!subscription) {
    subscription = await Subscription.create({
      user: userId,
      plan: "free",
      status: "active",
    });
  }
  return serialize(subscription);
}

/**
 * Mock upgrade flow. A real integration would create a checkout session here;
 * this immediately activates the requested plan for 30 days.
 */
async function upgrade(userId, plan) {
  if (!PLANS[plan]) throw ApiError.badRequest(`Unknown plan "${plan}"`);

  const subscription = await Subscription.findOneAndUpdate(
    { user: userId },
    {
      plan,
      status: "active",
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    { returnDocument: "after", upsert: true, setDefaultsOnInsert: true }
  );
  return serialize(subscription);
}

async function cancel(userId) {
  const subscription = await Subscription.findOne({ user: userId });
  if (!subscription) throw ApiError.notFound("No subscription found");
  subscription.status = "canceled";
  await subscription.save();
  return serialize(subscription);
}

function serialize(subscription) {
  const plan = PLANS[subscription.plan];
  return {
    id: subscription.id,
    plan: subscription.plan,
    planName: plan.name,
    priceMonthly: plan.priceMonthly,
    videoQuality: plan.videoQuality,
    maxProfiles: plan.maxProfiles,
    canStream: plan.canStream,
    status: subscription.status,
    currentPeriodEnd: subscription.currentPeriodEnd,
  };
}

module.exports = { getMine, upgrade, cancel };
