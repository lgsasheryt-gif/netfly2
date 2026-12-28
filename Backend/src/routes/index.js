const express = require("express");

const router = express.Router();

router.use("/auth", require("./auth.routes"));
router.use("/profiles", require("./profile.routes"));
router.use("/content", require("./content.routes"));
router.use("/data", require("./data.routes"));
router.use("/watchlist", require("./watchlist.routes"));
router.use("/history", require("./history.routes"));
router.use("/stream", require("./stream.routes"));
router.use("/subscriptions", require("./subscription.routes"));

// Legacy TMDB proxy routes (kept from the previous app; read-only).
router.use("/tmdb", require("../../routes/tmdbRoutes"));

module.exports = router;
