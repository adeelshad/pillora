# Pillora

_Full README will be completed in Milestone 9._

## Testing PWA

- The service worker is disabled in `npm run dev` so local development never caches stale files.
- To test installability and offline mode locally:
  1. Run `npm run build` followed by `npm run preview`.
  2. Open the preview URL in Chrome/Edge once online so the service worker precaches all assets.
  3. Open DevTools -> Application -> Service Workers / Manifest to verify registration, then toggle **Offline** in DevTools -> Network and reload (including deep links like `/medicines` and `/report`).

## Accessibility Checklist

- 18px base font size (`html { font-size: 18px; }`) with responsive layout verified at 360px width and 200% browser zoom.
- Minimum 48x48px tap targets across all controls, and 64px+ height on primary actions (`Taken`, `Save Medicine`, `Back to Today`).
- WCAG AA+ contrast (AAA on body text and headings) with icons + text labels (and SVG bar patterns on the report chart) so status never relies on color alone.
- Single `<h1>` per page with sequential heading levels, `<header>` / `<nav>` / `<main>` landmarks, and a keyboard-focusable skip-to-content link.
- Linked `<label htmlFor>` elements, `aria-describedby` / `role="alert"` inline validation, `aria-live="assertive"` reminder alerts, and focus-trapped modal dialogs (`Escape` to close, focus restored on close).
- Respects `prefers-reduced-motion`.
