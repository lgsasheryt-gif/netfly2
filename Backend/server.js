/**
 * NETFLY API bootstrap.
 * Layered architecture lives in ./src; this file only wires the app together.
 */
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const mongoose = require("mongoose");

const env = require("./src/config/env");
const logger = require("./src/config/logger");
const connectDB = require("./src/config/db");
const routes = require("./src/routes");
const { apiLimiter } = require("./src/middlewares/rateLimiter.middleware");
const { notFound, errorHandler } = require("./src/middlewares/error.middleware");

const app = express();

// ── Security headers ────────────────────────────────────────────────────────
app.use(helmet());

// ── CORS ────────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: env.CLIENT_URL.split(",").map((url) => url.trim()),
    credentials: true,
  })
);

// ── Request logging ─────────────────────────────────────────────────────────
if (env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// ── Body parsing (small limits to blunt oversized payloads) ─────────────────
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));

// ── Health check (no auth, no rate limit) ──────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({
    success: true,
    status: "ok",
    env: env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

app.get("/", (_req, res) =>
  res.json({ success: true, message: "NETFLY API is running", docs: "/health, /api/v1" })
);

// ── API v1 routes behind the global limiter ─────────────────────────────────
app.use("/api/v1", apiLimiter, routes);

// ── 404 + centralized error handling ────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Start & graceful shutdown ───────────────────────────────────────────────
let server;

connectDB()
  .then(() => {
    server = app.listen(env.PORT, () => {
      console.log("");
      console.log("  ============================================");
      console.log(`  NETFLY API listening on port ${env.PORT}`);
      console.log(`  Environment : ${env.NODE_ENV}`);
      console.log(`  Health     : ${env.BASE_URL}/health`);
      console.log(`  API base   : ${env.BASE_URL}/api/v1`);
      console.log("  ============================================");
    });
  })
  .catch((err) => {
    logger.error("Failed to start server", { error: err.message });
    process.exit(1);
  });

async function shutdown(signal) {
  logger.info(`${signal} received, shutting down gracefully`);
  if (server) {
    server.close(async () => {
      await mongoose.connection.close();
      logger.info("HTTP server and MongoDB connection closed");
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  logger.error("Unhandled rejection", { reason: String(reason) });
});

module.exports = app;
