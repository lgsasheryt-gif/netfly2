const ROLES = ["user", "admin"];

const MATURITY_RATINGS = ["ALL", "7+", "13+", "16+", "18+"];

const GENRES = [
  "action",
  "adventure",
  "animation",
  "comedy",
  "crime",
  "documentary",
  "drama",
  "fantasy",
  "horror",
  "romance",
  "sci-fi",
  "thriller",
];

const MAX_PROFILES_PER_ACCOUNT = 5;

/**
 * Subscription plans. `canStream` gates the /stream endpoints, so a Free
 * account must go through the (mock) upgrade flow before playback.
 */
const PLANS = {
  free: {
    name: "Free",
    priceMonthly: 0,
    maxProfiles: 1,
    videoQuality: "none",
    canStream: false,
  },
  standard: {
    name: "Standard",
    priceMonthly: 9.99,
    maxProfiles: 3,
    videoQuality: "1080p",
    canStream: true,
  },
  premium: {
    name: "Premium",
    priceMonthly: 14.99,
    maxProfiles: 5,
    videoQuality: "4K",
    canStream: true,
  },
};

const SUBSCRIPTION_STATUSES = ["active", "canceled", "expired"];

module.exports = {
  ROLES,
  MATURITY_RATINGS,
  GENRES,
  MAX_PROFILES_PER_ACCOUNT,
  PLANS,
  SUBSCRIPTION_STATUSES,
};
