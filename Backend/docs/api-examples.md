# NETFLY API — sample payloads & curl commands

Base URL: `http://localhost:5000/api/v1`

All authenticated requests need `Authorization: Bearer <accessToken>`.
Profile-scoped routes accept an optional `X-Profile-Id` header (defaults to the
account's first profile) and `X-Profile-Pin` when the profile is PIN-locked.

## 1. Register

```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Asha Roy",
    "email": "asha@example.com",
    "password": "Password123"
  }'
```

Response includes `data.tokens.accessToken`, `data.tokens.refreshToken`.

```json
{
  "success": true,
  "message": "Registered successfully",
  "data": {
    "user": { "id": "...", "name": "Asha Roy", "email": "asha@example.com", "role": "user" },
    "tokens": { "accessToken": "...", "refreshToken": "...", "tokenType": "Bearer" }
  }
}
```

## 2. Login

```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "asha@example.com", "password": "Password123"}'
```

## 3. Current user

```bash
curl http://localhost:5000/api/v1/auth/me \
  -H "Authorization: Bearer <accessToken>"
```

## 4. Refresh token (rotates both tokens)

```bash
curl -X POST http://localhost:5000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken": "<refreshToken>"}'
```

## 5. Create a movie (admin only)

```bash
curl -X POST http://localhost:5000/api/v1/content \
  -H "Authorization: Bearer <adminAccessToken>" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "movie",
    "title": "Neon Harbor",
    "synopsis": "A courier uncovers a smuggling ring in a rain-soaked port city.",
    "genres": ["thriller", "crime"],
    "releaseYear": 2023,
    "maturityRating": "16+",
    "ratingAverage": 8.4,
    "videoUrl": "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    "videoType": "mp4",
    "durationSeconds": 653
  }'
```

Add a season + episode to a series:

```bash
curl -X POST http://localhost:5000/api/v1/content/<contentId>/seasons \
  -H "Authorization: Bearer <adminAccessToken>" -H "Content-Type: application/json" \
  -d '{"seasonNumber": 2, "title": "Season 2"}'

curl -X POST http://localhost:5000/api/v1/content/<contentId>/seasons/2/episodes \
  -H "Authorization: Bearer <adminAccessToken>" -H "Content-Type: application/json" \
  -d '{
    "episodeNumber": 1,
    "title": "New Route",
    "durationSeconds": 320,
    "videoUrl": "http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    "videoType": "mp4"
  }'
```

## 6. Browse / search catalog

```bash
curl "http://localhost:5000/api/v1/content?page=1&limit=10&genre=thriller&year=2023&minRating=8&search=neon" \
  -H "Authorization: Bearer <accessToken>"

curl "http://localhost:5000/api/v1/data?page=1&limit=10" \
  -H "Authorization: Bearer <accessToken>"

curl http://localhost:5000/api/v1/content/trending -H "Authorization: Bearer <accessToken>"
curl http://localhost:5000/api/v1/content/featured -H "Authorization: Bearer <accessToken>"
```

## 7. Upgrade plan (mock) so streaming is allowed

```bash
curl -X POST http://localhost:5000/api/v1/subscriptions/upgrade \
  -H "Authorization: Bearer <accessToken>" -H "Content-Type: application/json" \
  -d '{"plan": "standard"}'
```

## 8. Save playback progress

```bash
curl -X PUT http://localhost:5000/api/v1/history/<contentId>/progress \
  -H "Authorization: Bearer <accessToken>" -H "Content-Type: application/json" \
  -d '{"resumeAt": 215, "durationSeconds": 596}'
```

For series episodes:

```json
{ "season": 1, "episode": 1, "resumeAt": 90 }
```

## 9. Continue Watching row

```bash
curl http://localhost:5000/api/v1/history/continue \
  -H "Authorization: Bearer <accessToken>"
```

## 10. My List

```bash
curl -X POST http://localhost:5000/api/v1/watchlist/<contentId> \
  -H "Authorization: Bearer <accessToken>"

curl http://localhost:5000/api/v1/watchlist \
  -H "Authorization: Bearer <accessToken>"

curl -X DELETE http://localhost:5000/api/v1/watchlist/<contentId> \
  -H "Authorization: Bearer <accessToken>"
```

## 11. Streaming

Get metadata + signed playback URL (requires Standard/Premium):

```bash
curl http://localhost:5000/api/v1/stream/<contentId> \
  -H "Authorization: Bearer <accessToken>"

# series episodes:
curl "http://localhost:5000/api/v1/stream/<contentId>?season=1&episode=1" \
  -H "Authorization: Bearer <accessToken>"
```

Play from the signed URL (redirects to the CDN file, or streams a local file
with HTTP Range support when `STREAM_LOCAL_DIR` is configured):

```bash
curl -i "http://localhost:5000/api/v1/stream/<contentId>/play?token=<token>"

# Range request (chunked seek):
curl -i -H "Range: bytes=0-1023" \
  "http://localhost:5000/api/v1/stream/<contentId>/play?token=<token>"
```

## 12. Profiles (max 5 per account)

```bash
curl http://localhost:5000/api/v1/profiles -H "Authorization: Bearer <accessToken>"

curl -X POST http://localhost:5000/api/v1/profiles \
  -H "Authorization: Bearer <accessToken>" -H "Content-Type: application/json" \
  -d '{"name": "Kids", "avatarUrl": "", "maturityRating": "7+", "isKids": true, "pin": "1234"}'
```

PIN-locked profiles require `X-Profile-Pin: 1234` on profile-scoped routes.
