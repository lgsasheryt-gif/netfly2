const TMDB_BASE_URL = process.env.TMDB_BASE_URL || "https://api.themoviedb.org/3";
const TMDB_API_KEY  = process.env.TMDB_API_KEY;
const TMDB_IMAGE_BASE_URL = process.env.TMDB_IMAGE_BASE_URL || "https://image.tmdb.org/t/p";

if (!TMDB_API_KEY) {
  throw new Error("TMDB_API_KEY is missing from .env");
}

// Build a full TMDB API URL with key appended
const tmdbUrl = (path, params = {}) => {
  const url = new URL(`${TMDB_BASE_URL}${path}`);
  url.searchParams.set("api_key", TMDB_API_KEY);
  url.searchParams.set("language", "en-US");
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  return url.toString();
};

// Full image URL helper
const imageUrl = (filePath, size = "w500") => {
  if (!filePath) return null;
  return `${TMDB_IMAGE_BASE_URL}/${size}${filePath}`;
};

module.exports = { tmdbUrl, imageUrl };
