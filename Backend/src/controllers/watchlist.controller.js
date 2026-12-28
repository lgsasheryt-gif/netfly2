const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const watchlistService = require("../services/watchlist.service");

const add = asyncHandler(async (req, res) => {
  const { item, alreadyInList } = await watchlistService.addItem(
    req.profile,
    req.params.contentId
  );
  ApiResponse.success(res, {
    data: item,
    message: alreadyInList ? "Already in your list" : "Added to My List",
    status: alreadyInList ? 200 : 201,
  });
});

const remove = asyncHandler(async (req, res) => {
  await watchlistService.removeItem(req.profile, req.params.contentId);
  ApiResponse.success(res, { message: "Removed from My List" });
});

const list = asyncHandler(async (req, res) => {
  const items = await watchlistService.listItems(req.profile);
  ApiResponse.success(res, { data: items });
});

module.exports = { add, remove, list };
