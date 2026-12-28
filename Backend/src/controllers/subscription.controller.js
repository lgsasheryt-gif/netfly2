const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const subscriptionService = require("../services/subscription.service");

const getMine = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.getMine(req.user.id);
  ApiResponse.success(res, { data: subscription });
});

const upgrade = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.upgrade(req.user.id, req.body.plan);
  ApiResponse.success(res, { data: subscription, message: `Upgraded to ${subscription.planName}` });
});

const cancel = asyncHandler(async (req, res) => {
  const subscription = await subscriptionService.cancel(req.user.id);
  ApiResponse.success(res, { data: subscription, message: "Subscription canceled" });
});

const plans = asyncHandler(async (_req, res) => {
  ApiResponse.success(res, { data: require("../config/constants").PLANS });
});

module.exports = { getMine, upgrade, cancel, plans };
