const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const historyService = require("../services/history.service");

const saveProgress = asyncHandler(async (req, res) => {
  const doc = await historyService.saveProgress(
    req.profile,
    req.params.contentId,
    req.body
  );
  ApiResponse.success(res, { data: doc, message: "Progress saved" });
});

const markCompleted = asyncHandler(async (req, res) => {
  const doc = await historyService.markCompleted(
    req.profile,
    req.params.contentId,
    req.body
  );
  ApiResponse.success(res, { data: doc, message: "Marked as completed" });
});

const continueWatching = asyncHandler(async (req, res) => {
  const items = await historyService.continueWatching(req.profile);
  ApiResponse.success(res, { data: items });
});

const listHistory = asyncHandler(async (req, res) => {
  const items = await historyService.listHistory(req.profile);
  ApiResponse.success(res, { data: items });
});

module.exports = { saveProgress, markCompleted, continueWatching, listHistory };
