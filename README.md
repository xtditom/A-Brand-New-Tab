# Still — A Brand New Tab

A quiet, local-first new tab. Minimal by default; useful when you make it yours.

**Phase 3 is implemented:** optional habit tracking, recurring local events and
keyboard calendar navigation, alongside the offline foundation and optional online features. No required permissions,
accounts or analytics; no network requests in the default experience. See the
[product plan](docs/PRODUCT_PLAN.md) and [Phase 2 design](docs/PHASE_2.md) and [Phase 3 plan](docs/PHASE_3.md).

## Run it

Requires Node.js 22.12+ (Node 24 recommended), npm, and Python 3 for packaging.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. Preview and extension storage are separate. To test the
production CSP, use `npm run build` followed by `npm run preview`.

## Install in Chrome

```sh
npm run build
```

1. Open `chrome://extensions` and enable **Developer mode**.
2. Choose **Load unpacked** and select this repository’s `dist` directory.
3. Open a new tab and accept Chrome’s new-tab change prompt if shown.

After rebuilding, reload the extension from `chrome://extensions`. Keep the same
directory so the unpacked extension retains its identity and local data.

## Make it yours

- **Essentials:** digital or analog clock, date, custom greeting, five search
  engines, custom HTTP(S) shortcuts, and small optional shortcut preset categories.
- **Optional widgets:** tasks, quick notes, daily focus, Pomodoro, timer/stopwatch,
  arithmetic calculator, calendar with local events, world clocks, daily thoughts, and habits with weekday schedules, recent check-ins and streaks.
- **Calendar:** local all-day events with daily, weekday, weekly, monthly or yearly
  recurrence, optional end dates, reversible skipped occurrences and keyboard navigation.
- **Appearance:** light/dark/system themes, arbitrary accent and solid colors,
  three ambient gradients, six local photos per profile with automatic rotation,
  dimming, typography, text size, spacing, radius, blur, opacity, and page width.
- **Layouts:** drag widget headers or use accessible move buttons; switch normal
  and wide sizes. Up to eight independent profiles, with duplication.
- **Online:** manual-city or one-time location weather, Wikipedia topic suggestions,
  and three curated Commons landscapes with rotation and attribution. Each feature
  has a disclosure, separate consent, narrow optional permissions and cache removal.
- **Your data:** JSON export/import with photos, validation and restore preview,
  raw recovery export, individual section resets, and a confirmed full reset.

**Ctrl/Cmd+K** opens quick actions. **/** focuses search outside text inputs.
**Escape** closes dialogs or exits arrangement. Tab and Shift+Tab navigate controls.

Everything is optional, including the clock and search. Hidden widgets retain
their data. Changes save automatically and appear in other open tabs.

## Validate and package

```sh
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
npm run package
```

The browser suite tests the production build/CSP, both themes, keyboard navigation,
accessibility, responsive layouts, persistence, multi-tab updates, malformed
backups, quota failures, photo backup round trips, and the actual MV3 override in
Chromium. Review images are generated in `test-results/` and listing assets in
`release/store-assets/`. Use `npm run check` for the full gate.

`npm run package` creates `release/still-0.3.0.zip` with the manifest at its root.
The validator rejects unexpected permissions, remote/dynamic scripts, missing
icons, and oversized startup/total JavaScript. The lockfile pins installed versions.
`npm run format` formats source; `npm run format:check` verifies formatting.

## Architecture

TypeScript + Preact + Vite; Zod for runtime validation. Preact and Zod are the only
runtime libraries. No router, state framework, backend, content script or service
worker. Optional settings and widget modules load from the local package.
System fonts and SVG icons avoid resource fetches.

| Directory        | Responsibility                                                  |
| ---------------- | --------------------------------------------------------------- |
| `src/components` | Page elements, dialogs, command palette, error boundaries       |
| `src/widgets`    | Optional tools and widget catalog                               |
| `src/settings`   | Appearance, widget, shortcut, profile, and data panels          |
| `src/services`   | Typed schemas, persistence, images, backups, time, arithmetic   |
| `src/styles`     | Shared design tokens, responsive page and component styles      |
| `public`         | MV3 manifest, icons and third-party notices                     |
| `tests`          | Unit, browser, accessibility, security and release-asset checks |
| `scripts`        | Build validation, deterministic icon and ZIP generation         |

See [engineering notes](docs/ENGINEERING.md), [privacy policy](docs/PRIVACY.md),
and the [Chrome Web Store release checklist](docs/RELEASE.md).

## Scope and known limits

Open-Meteo’s free endpoint is for **noncommercial use**, without an uptime guarantee.
Commercial distribution requires an appropriate provider arrangement before release.
Suggestions are English Wikipedia topics, not general web autocomplete. Online
consent is device-wide and never restored from a backup. Weather locations are
rounded but potentially identifying; see the [privacy policy](docs/PRIVACY.md).

Timers reconcile elapsed time after sleep/reopening; they do not notify while all
Still tabs are closed. Calendar events are local, all-day entries. The calculator
supports arithmetic; postfix `%` divides by 100. World clocks use your browser’s
IANA time-zone database. Resizing uses grid widths, not free pixel positioning.
Simultaneous storage writes are last-write-wins; there is no collaborative editing
or cloud sync. Custom photo/color combinations may require dimming for readability.
Backups are unencrypted. Habits retain at most 366 check-in dates; the rolling
window is trimmed when a check-in is edited. Streaks use the current schedule.
Monthly/yearly events skip nonexistent dates. There is no external calendar sync.

This is a tested Phase 3 release candidate, **not a published or store-approved
extension**. Publishing the privacy policy, verifying publisher/support details,
manual assistive-technology/platform review, and store submission remain human gates.
