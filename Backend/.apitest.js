/**
 * Temporary end-to-end check. Boots the real server, exercises the API,
 * writes results to .apitest-result.txt, then exits.
 */
const fs = require("fs");
const path = require("path");

const BASE = "http://localhost:5000";
const out = [];

async function call(method, urlPath, { body, token, headers } = {}) {
  const res = await fetch(BASE + urlPath, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    redirect: "manual",
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* redirect or empty body */
  }
  return { status: res.status, json, location: res.headers.get("location") };
}

(async () => {
  try {
    require("./server.js");
    await new Promise((r) => setTimeout(r, 2500));

    const health = await call("GET", "/health");
    out.push(`health ${health.status} ${health.json && health.json.status}`);

    const email = `tester${Date.now()}@example.com`;
    const reg = await call("POST", "/api/v1/auth/register", {
      body: { name: "Test User", email, password: "Password123" },
    });
    out.push(`register ${reg.status} role=${reg.json.data.user.role}`);
    const token = reg.json.data.tokens.accessToken;
    const refresh = reg.json.data.tokens.refreshToken;

    const badLogin = await call("POST", "/api/v1/auth/login", {
      body: { email, password: "wrongpass1" },
    });
    out.push(`badLogin ${badLogin.status} (${badLogin.json.message})`);

    const me = await call("GET", "/api/v1/auth/me", { token });
    out.push(`me ${me.status} ${me.json.data.email}`);

    const ref = await call("POST", "/api/v1/auth/refresh", {
      body: { refreshToken: refresh },
    });
    out.push(`refresh ${ref.status} rotated=${ref.json.data.tokens.refreshToken !== refresh}`);
    const token2 = ref.json.data.tokens.accessToken;

    const profiles = await call("GET", "/api/v1/profiles", { token: token2 });
    out.push(`profiles ${profiles.status} count=${profiles.json.data.length}`);
    const profileId = profiles.json.data[0].id;
    out.push(`profileIdValue ${typeof profileId} ${String(profileId).slice(0, 40)}`);
    out.push("profilesFirst " + JSON.stringify(profiles.json.data[0]).slice(0, 300));

    const newProfile = await call("POST", "/api/v1/profiles", {
      token: token2,
      body: { name: "Kids", maturityRating: "7+", isKids: true, pin: "1234" },
    });
    out.push(`createProfile ${newProfile.status} hasPin=${newProfile.json.data.hasPin}`);

    // Write access must be refused for a normal user.
    const forbidden = await call("POST", "/api/v1/content", {
      token: token2,
      body: { type: "movie", title: "Hack Attempt", releaseYear: 2020 },
    });
    out.push(`userCreateContent ${forbidden.status} (${forbidden.json.message})`);

    const catalog = await call("GET", "/api/v1/content?limit=50", { token: token2 });
    out.push(`listContent ${catalog.status} items=${catalog.json.data.length}`);
    const movie = catalog.json.data.find((c) => c.type === "movie");
    const series = catalog.json.data.find((c) => c.type === "series");
    if (!movie || !series) throw new Error("Seed data missing (movie/series)");

    const search = await call("GET", "/api/v1/content?search=night&genre=crime", { token: token2 });
    out.push(`searchContent ${search.status} items=${search.json.data.length}`);

    const trending = await call("GET", "/api/v1/content/trending", { token: token2 });
    out.push(`trending ${trending.status} items=${trending.json.data.length}`);

    // Streaming must be blocked on the free plan.
    const streamBlocked = await call("GET", `/api/v1/stream/${movie.id}`, { token: token2 });
    out.push(`streamFreePlan ${streamBlocked.status} (${streamBlocked.json.message})`);

    const upgrade = await call("POST", "/api/v1/subscriptions/upgrade", {
      token: token2,
      body: { plan: "standard" },
    });
    out.push(`upgrade ${upgrade.status} plan=${upgrade.json.data.plan} canStream=${upgrade.json.data.canStream}`);

    let stream;
    try {
      stream = await call("GET", `/api/v1/stream/${movie.id}`, { token: token2 });
    } catch (err) {
      out.push("streamInfoCall threw: " + err.message);
      out.push(String(err.stack).split("\n").slice(0, 5).join("\n"));
      throw err;
    }
    out.push(`streamInfoStatus ${stream.status} msg=${stream.json && stream.json.message}`);
    out.push("streamInfoBody " + JSON.stringify(stream.json).slice(0, 500));
    if (!stream.json || !stream.json.data) throw new Error("streamInfo returned no data");
    out.push(`streamInfo ${stream.status} type=${stream.json.data.media.videoType} signedUrl=${stream.json.data.playback.url.includes("/play?token=")}`);

    const play = await call("GET", stream.json.data.playback.url.replace(BASE, ""));
    out.push(`playRedirect ${play.status} -> ${String(play.location).slice(0, 60)}`);

    const seriesStream = await call("GET", `/api/v1/stream/${series.id}?season=1&episode=2`, { token: token2 });
    out.push(`seriesStreamInfo ${seriesStream.status} duration=${seriesStream.json.data.media.durationSeconds}`);

    const progress = await call("PUT", `/api/v1/history/${movie.id}/progress`, {
      token: token2,
      headers: { "X-Profile-Id": profileId },
      body: { resumeAt: 215, durationSeconds: 596 },
    });
    out.push(`progressStatus ${progress.status} msg=${progress.json && progress.json.message}`);
    out.push("progressBody " + JSON.stringify(progress.json).slice(0, 400));
    if (!progress.json || !progress.json.data) throw new Error("progress returned no data");
    out.push(`progress ${progress.status} resumeAt=${progress.json.data.resumeAt}`);

    const seriesProgress = await call("PUT", `/api/v1/history/${series.id}/progress`, {
      token: token2,
      headers: { "X-Profile-Id": profileId },
      body: { season: 1, episode: 1, resumeAt: 45 },
    });
    out.push(`seriesProgress ${seriesProgress.status} episodeKey=${seriesProgress.json.data.episodeKey}`);

    const continueRow = await call("GET", "/api/v1/history/continue", {
      token: token2,
      headers: { "X-Profile-Id": profileId },
    });
    out.push(
      `continueWatching ${continueRow.status} items=${continueRow.json.data.length} first=${continueRow.json.data[0].content && continueRow.json.data[0].content.title}`
    );

    const complete = await call("PATCH", `/api/v1/history/${movie.id}/complete`, {
      token: token2,
      headers: { "X-Profile-Id": profileId },
      body: {},
    });
    out.push(`markComplete ${complete.status} completed=${complete.json.data.completed}`);

    const afterComplete = await call("GET", "/api/v1/history/continue", {
      token: token2,
      headers: { "X-Profile-Id": profileId },
    });
    out.push(`continueAfterComplete ${afterComplete.status} items=${afterComplete.json.data.length}`);

    const wlAdd = await call("POST", `/api/v1/watchlist/${series.id}`, {
      token: token2,
      headers: { "X-Profile-Id": profileId },
    });
    out.push(`watchlistAdd ${wlAdd.status}`);
    const wl = await call("GET", "/api/v1/watchlist", {
      token: token2,
      headers: { "X-Profile-Id": profileId },
    });
    out.push(`watchlistList ${wl.status} items=${wl.json.data.length}`);
    const wlDel = await call("DELETE", `/api/v1/watchlist/${series.id}`, {
      token: token2,
      headers: { "X-Profile-Id": profileId },
    });
    out.push(`watchlistRemove ${wlDel.status}`);

    // Admin flow: login with seed credentials, create content.
    const env = require("./src/config/env");
    const adminLogin = await call("POST", "/api/v1/auth/login", {
      body: { email: env.SEED_ADMIN_EMAIL, password: env.SEED_ADMIN_PASSWORD },
    });
    out.push(`adminLogin ${adminLogin.status} role=${adminLogin.json.data.user.role}`);
    const adminToken = adminLogin.json.data.tokens.accessToken;

    const created = await call("POST", "/api/v1/content", {
      token: adminToken,
      body: {
        type: "movie",
        title: `Neon Harbor ${Date.now()}`,
        synopsis: "A courier uncovers a smuggling ring.",
        genres: ["thriller", "crime"],
        releaseYear: 2023,
        maturityRating: "16+",
        ratingAverage: 8.4,
        videoUrl: "http://example.com/neon.mp4",
        videoType: "mp4",
        durationSeconds: 653,
      },
    });
    out.push(`adminCreateContent ${created.status} slug=${created.json.data.slug}`);

    const addSeason = await call("POST", `/api/v1/content/${series.id}/seasons`, {
      token: adminToken,
      body: { seasonNumber: 2, title: "Season 2" },
    });
    out.push(`adminAddSeason ${addSeason.status} seasons=${addSeason.json.data.seasons.length}`);
    const addEp = await call("POST", `/api/v1/content/${series.id}/seasons/2/episodes`, {
      token: adminToken,
      body: { episodeNumber: 1, title: "New Route", durationSeconds: 320 },
    });
    out.push(`adminAddEpisode ${addEp.status}`);

    const badContent = await call("POST", "/api/v1/content", {
      token: adminToken,
      body: { type: "movie", title: "Bad Genre Movie", genres: ["western"] },
    });
    out.push(`invalidGenreRejected ${badContent.status}`);

    const notFound = await call("GET", "/api/v1/content/000000000000000000000000", { token: token2 });
    out.push(`missingContent ${notFound.status}`);

    const logout = await call("POST", "/api/v1/auth/logout", {
      token: token2,
      body: { refreshToken: ref.json.data.tokens.refreshToken },
    });
    const reuseRefresh = await call("POST", "/api/v1/auth/refresh", {
      body: { refreshToken: ref.json.data.tokens.refreshToken },
    });
    out.push(`logout ${logout.status}; refreshTokenReuse ${reuseRefresh.status} (${reuseRefresh.json.message})`);

    out.push("ALL API CHECKS DONE");
  } catch (err) {
    out.push("APITEST FAILED: " + err.message);
    out.push(String(err.stack).split("\n").slice(1, 6).join("\n"));
  }
  fs.writeFileSync(path.join(__dirname, ".apitest-result.txt"), out.join("\n"));
  process.exit(0);
})();
