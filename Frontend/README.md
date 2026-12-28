# NETFLY frontend

NETFLY is a responsive React app for browsing the catalog, managing profiles
and a watchlist, choosing a subscription, and playing movies or series.

## Run locally

1. Start the backend from `Backend`:

   ```powershell
   npm install
   npm run dev
   ```

2. In another terminal, start the frontend from `Frontend`:

   ```powershell
   npm install
   npm run dev
   ```

3. Open `http://localhost:3000`. The Vite dev server proxies `/api` requests
   to `http://localhost:5000`. Set `VITE_API_URL` in a local `.env` file if
   the API is hosted elsewhere; see `.env.example`.

Browse and search TMDB movies, view their details, and watch available trailers
without signing in. Sign in for NETFLY's private catalog, profiles, watchlist,
history, and playback features. If the private catalog is empty, seed the
backend demo content with `npm run seed` from `Backend`.
Admins use the same sign-in page; the account role controls access to Content
Studio.

Movie discovery also uses the TMDB API. Set `TMDB_API_KEY` in `Backend/.env`
with your TMDB v3 API key and restart the backend. TMDB movies open on TMDB;
TMDB movie details and available official trailers open inside NETFLY. TMDB
does not provide full movie streams; NETFLY playback is only available for
titles with a configured, licensed media source.

## Checks

```powershell
npm run lint
npm run build
```
