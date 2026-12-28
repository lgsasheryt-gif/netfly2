const asyncHandler = require("../utils/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const contentService = require("../services/content.service");

const create = asyncHandler(async (req, res) => {
  const content = await contentService.createContent(req.body);
  ApiResponse.success(res, { data: content, message: "Content created", status: 201 });
});

const list = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 20);
  const result = await contentService.listContents(req.query, { page, limit });
  ApiResponse.success(res, { data: result.items, meta: result.meta });
});

const getOne = asyncHandler(async (req, res) => {
  const content = await contentService.getContent(req.params.idOrSlug);
  ApiResponse.success(res, { data: content });
});

const update = asyncHandler(async (req, res) => {
  const content = await contentService.updateContent(req.params.contentId, req.body);
  ApiResponse.success(res, { data: content, message: "Content updated" });
});

const remove = asyncHandler(async (req, res) => {
  await contentService.deleteContent(req.params.contentId);
  ApiResponse.success(res, { message: "Content deleted" });
});

const addSeason = asyncHandler(async (req, res) => {
  const content = await contentService.addSeason(req.params.contentId, req.body);
  ApiResponse.success(res, { data: content, message: "Season added", status: 201 });
});

const addEpisode = asyncHandler(async (req, res) => {
  const content = await contentService.addEpisode(
    req.params.contentId,
    req.params.seasonNumber,
    req.body
  );
  ApiResponse.success(res, { data: content, message: "Episode added", status: 201 });
});

const trending = asyncHandler(async (req, res) => {
  const items = await contentService.trending(Number(req.query.limit) || 10);
  ApiResponse.success(res, { data: items });
});

const featured = asyncHandler(async (req, res) => {
  const items = await contentService.featured(Number(req.query.limit) || 5);
  ApiResponse.success(res, { data: items });
});

module.exports = {
  create,
  list,
  getOne,
  update,
  remove,
  addSeason,
  addEpisode,
  trending,
  featured,
};
