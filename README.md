# Pillora

An offline-first medicine reminder PWA designed for older adults and their families.

![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?logo=tailwindcss&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-Offline_Ready-0f766e)

## Live Demo

- **App:** https://pillora-alpha.vercel.app/

## Problem

Older adults often take multiple medicines at different times of day, making it easy to miss a dose or accidentally take the same dose twice. Small text, cluttered screens, and low-contrast buttons make many health apps frustrating to use for people with low tech comfort. At the same time, family members do not have a quick way to check whether doses were taken.

## Solution

Pillora keeps everything simple, calm, and stored locally on the device using IndexedDB. It opens directly to today's schedule with large, clear buttons to mark doses as taken or skipped, warns before logging a duplicate dose, and provides a 7-day adherence report—all working offline without accounts or a backend.

## Screenshots

|                                               Today Schedule                                               |                                         Add Medicine                                          |                                           Weekly Report                                           |                                         In-App Reminder                                         |
| :--------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------: |
| ![Pillora Today screen showing progress summary, Next dose card, and Morning doses](screenshots/today.png) | ![Pillora Add Medicine form with medicine name, dosage, and time inputs](screenshots/add.png) | ![Pillora Weekly Report showing adherence percentage and 7-day bar chart](screenshots/report.png) | ![Pillora Settings and Help page with the top in-app reminder banner](screenshots/reminder.png) |

## Features

### Dose tracking

- Today view sorted by time and grouped into **Morning**, **Afternoon**, and **Evening**.
- Prominent **Next dose** card and daily progress bar (`X of Y doses taken today`).
- Large **Taken** and **Skip** buttons, same-day **Undo**, and **double-dose confirmation** dialog.
- Add, edit, and delete medicines with multiple daily times, day-of-week toggles (`Mon`–`Sun` + `Every day`), optional end date, and notes.

### Reminders

- Polls every 30 seconds in local time for due pending doses while the app is open or in the background.
- Large `aria-live="assertive"` in-app banner with **Taken** and **Snooze (10 min)** actions.
- Opt-in Web Notifications with a friendly explanation card before requesting permission, plus a **Send test reminder** button in **Settings & Help**.

### Reports

- 7-day adherence percentage (`taken / (taken + missed)`), with skipped doses excluded from the percentage and shown separately.
- Recharts bar chart with distinct solid/striped fills, icon legend, and an accessible HTML data table below it.
- Chronological **Missed doses** list (newest first).

### Offline and PWA

- Installable web app (`vite-plugin-pwa`) with custom SVG/PNG icons, standalone display, and `navigateFallback` for offline deep links.
- Prompted service worker updates (`"A new version of Pillora is ready"`), one-time offline-ready notice, and live offline status banner.

### Accessibility

- 18px base font size, 48x48px+ tap targets (64px+ for primary actions), high-contrast palette, and `prefers-reduced-motion` support.
- Full keyboard navigation, focus-trapped dialogs, linked form labels, and icon + text status indicators.

## Design Decisions

- **18px+ base font size**: Setting `html { font-size: 18px; }` scales all `rem` typography up from the standard 16px default so labels, times, and instructions remain comfortable to read on phones and at 200% zoom.
- **64px primary action buttons**: Primary actions (`Taken`, `Save Medicine`, `Back to Today`) are at least `64px` tall (`min-h-16`) to reduce tap errors for users with tremor or reduced dexterity, while secondary controls stay at least `48x48px`.
- **Icon + text for every status**: Every status badge (`Pending`, `Taken`, `Missed`, `Skipped`) and chart series pairs a distinct icon or SVG stripe pattern with a text label so meaning is never conveyed by color alone.
- **Double-dose protection**: Once a dose is marked `taken`, tapping **Already taken** opens an accessible confirmation dialog warning that the dose was already logged (and at what time) before allowing another entry.

## Technical Highlights

- **Duplicate-free dose generation**: `ensureDoseLogsForDate` runs inside a Dexie `rw` transaction over `medicines` and `doseLogs`, checking existing `[medicineId+scheduledAt]` pairs in local day bounds so repeated calls never create duplicate rows.
- **2-hour missed rule**: `getEffectiveDoseStatus` treats any `pending` dose more than 2 hours past its `scheduledAt` timestamp as `missed` without mutating historical logs unnecessarily, while refreshing every 30 seconds and across midnight rollover.
- **In-memory weekly report backfill**: `buildWeeklyReport` computes the last 7 days purely in memory by generating expected doses from active medicine schedules (`daysOfWeek`, `startDate`, `endDate`) and merging existing `DoseLog` records—so unlogged past days still count accurately as missed without writing backfill rows to IndexedDB.
- **Dexie schema migration**: Upgraded `PilloraDatabase` from version 1 to version 2 to add `remindedAt` on `DoseLog` while preserving all existing user records.
- **Notification approach**: Tracks `remindedAt` per dose so reminders never fire twice across page refreshes, triggers only for doses due within the last 2 hours, and uses `ServiceWorkerRegistration.showNotification()` when available with a fallback to `new Notification()`.

## Tech Stack

| Category             | Technology                                       |
| :------------------- | :----------------------------------------------- |
| Framework            | React 19 + TypeScript (strict)                   |
| Build Tool           | Vite 8                                           |
| Styling              | Tailwind CSS v4 (`@tailwindcss/vite`)            |
| Routing              | React Router (`react-router-dom`)                |
| Local Storage        | Dexie + `dexie-react-hooks` (IndexedDB)          |
| Charts               | Recharts                                         |
| Icons                | Lucide React                                     |
| PWA                  | `vite-plugin-pwa` + `@vite-pwa/assets-generator` |
| Testing              | Vitest + `fake-indexeddb` + `axe-core`           |
| Linting & Formatting | ESLint (`eslint-plugin-jsx-a11y`) + Prettier     |

## Testing

Run the full test suite with:

```bash
npm test
```

The Vitest suite covers:

- **Schedule logic** (`src/lib/__tests__/schedule.test.ts`): `daysOfWeek` filtering, `startDate`/`endDate` boundaries, duplicate-safe `DoseLog` creation, and the 2-hour missed threshold.
- **Today summary** (`src/lib/__tests__/today.test.ts`): Morning/Afternoon/Evening grouping, next pending dose selection, and progress counts.
- **Reminders** (`src/lib/__tests__/reminders.test.ts`): Due-window checks, `remindedAt` deduplication, and taken/skipped exclusions.
- **Weekly report** (`src/lib/__tests__/report.test.ts`): Adherence math, skipped-dose exclusion, no-data handling, and unlogged past-day backfill.
- **Accessibility audits** (`src/__tests__/a11y.test.tsx`): Automated `axe-core` checks across all pages, `BottomNav`, and `ConfirmDialog`.

## How to Run Locally

```bash
git clone https://github.com/adeelshad/pillora.git
cd pillora
npm install
npm run dev
```

To create and preview a production build:

```bash
npm run build
npm run preview
```

## Testing the PWA

- The service worker is **disabled in `npm run dev`** (`devOptions: { enabled: false }`) so local development never caches stale files.
- To test installability and offline support:
  1. Run `npm run build` followed by `npm run preview`.
  2. Open the preview URL once while online.
  3. Open **DevTools -> Application -> Manifest & Service Workers** to verify registration and precached assets.
  4. Toggle **Offline** in **DevTools -> Network** and reload `/`, `/medicines`, or `/report` to confirm offline navigation fallback works.

## Accessibility Checklist

- 18px base font size (`html { font-size: 18px; }`) with responsive layout verified at 360px width and 200% browser zoom.
- Minimum 48x48px tap targets across all controls, and 64px+ height on primary actions (`Taken`, `Save Medicine`, `Back to Today`).
- WCAG AA+ contrast (AAA on body text and headings) with icons + text labels (and SVG bar patterns on the report chart) so status never relies on color alone.
- Single `<h1>` per page with sequential heading levels, `<header>` / `<nav>` / `<main>` landmarks, and a keyboard-focusable skip-to-content link.
- Linked `<label htmlFor>` elements, `aria-describedby` / `role="alert"` inline validation, `aria-live="assertive"` reminder alerts, and focus-trapped modal dialogs (`Escape` to close, focus restored on close).
- Respects `prefers-reduced-motion`.
- Lighthouse: Performance __ / Accessibility __ / Best Practices __ / PWA __

## Known Limitations and Future Improvements

- **Closed-app notifications**: Reminders currently work only while Pillora is open or running in the background. Reliable notifications when the app is completely closed require Web Push with a backend scheduler (planned).
- **Device-only storage**: All data stays in IndexedDB on the current device, so there is no automatic sync between family members yet.
- **Caregiver view**: Planned read-only or shared summary view for family members to check adherence remotely.
- **Multi-language support**: Planned localization for non-English-speaking older adults.

## Author

**Adeel Shad**

- GitHub: https://github.com/adeelshad
- LinkedIn: https://www.linkedin.com/in/adeel-shad-549a78370
