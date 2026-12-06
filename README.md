# Pillora

_Full README will be completed in Milestone 9._

## Testing PWA

- The service worker is disabled in `npm run dev` so local development never caches stale files.
- To test installability and offline mode locally:
  1. Run `npm run build` followed by `npm run preview`.
  2. Open the preview URL in Chrome/Edge once online so the service worker precaches all assets.
  3. Open DevTools -> Application -> Service Workers / Manifest to verify registration, then toggle **Offline** in DevTools -> Network and reload (including deep links like `/medicines` and `/report`).
