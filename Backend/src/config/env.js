/**
 * Environment loader. Validates every required variable with Joi and fails
 * fast at startup instead of crashing at runtime with "undefined secret".
 */
const path = require("path");
const Joi = require("joi");

require("dotenv").config({ path: path.resolve(process.cwd(), ".env") });

const schema = Joi.object({
  PORT: Joi.number().default(5000),
  NODE_ENV: Joi.string()
    .valid("development", "production", "test")
    .default("development"),
  BASE_URL: Joi.string().default("http://localhost:5000"),
  CLIENT_URL: Joi.string().default("http://localhost:3000"),

  MONGO_URI: Joi.string().required(),

  JWT_SECRET: Joi.string().min(16).required(),
  JWT_REFRESH_SECRET: Joi.string().min(16).required(),
  JWT_ACCESS_EXPIRES_IN: Joi.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default("7d"),

  RATE_LIMIT_WINDOW_MS: Joi.number().default(900000),
  RATE_LIMIT_MAX: Joi.number().default(100),
  AUTH_RATE_LIMIT_MAX: Joi.number().default(20),

  // HMAC secret for short-lived signed playback URLs
  STREAM_SECRET: Joi.string().min(16).required(),
  STREAM_URL_TTL_SECONDS: Joi.number().default(300),

  // Optional local directory served by the /stream/:id/play endpoint with
  // HTTP Range support (for demo files). Leave empty to redirect to CDN URLs.
  STREAM_LOCAL_DIR: Joi.string().allow("").default(""),

  SEED_ADMIN_EMAIL: Joi.string().default("admin@netfly.dev"),
  SEED_ADMIN_PASSWORD: Joi.string().default("Admin@12345"),
})
  .unknown(true)
  .required();

const { value, error } = schema.validate(process.env);
if (error) {
  // Print only the missing/invalid keys, never secret values.
  console.error(
    "Invalid environment configuration:",
    error.details.map((d) => d.message).join("; ")
  );
  process.exit(1);
}

module.exports = value;
