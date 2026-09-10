# Still — A Brand New Tab

## Product

A quiet starting point, with useful tools on demand. Default: a clock, greeting,
search, and four editable shortcuts. Every other widget is opt-in. No onboarding
wall, feeds, ads, accounts, telemetry, or requests on startup.

## Phases and acceptance gates

### Phase 1 / offline MVP (complete)

1. Foundation: strict TypeScript, Preact, Vite, MV3, versioned validated storage.
2. Minimal page: digital/analog clock, date, greeting, engine selection, custom
   links and optional category presets. Search only navigates on submission.
3. Optional tools: tasks, notes, daily focus, Pomodoro, timer/stopwatch,
   safe arithmetic calculator, local calendar events, world clocks, quotes.
4. Customization: light/dark/system, accent and background colors, typography,
   spacing, radius, transparency, blur, width; gradients and local images;
   image rotation; widget ordering and widths; independent named profiles.
5. Command palette, keyboard shortcuts, JSON backup/restore including images,
   section resets, full reset, local privacy dashboard.
6. Gates: typecheck, unit tests, browser flows, accessibility scan, real unpacked
   Chromium extension smoke test, bundle budgets, CSP and manifest checks.

### Phase 2 / separately gated network features (implemented)

Weather via Open-Meteo (manual city first, optional one-time location), English
Wikipedia topic suggestions, and curated Commons wallpapers. Each uses explicit
consent, narrow optional permissions, caching, cancellation and revoke/delete
controls. Backup restore disables all connections. See [Phase 2](PHASE_2.md) for
provider terms, data contracts, milestones and source references.

### Phase 3 / local routines (implemented)

Optional habit tracking with weekday schedules, recent check-ins and bounded
history; recurring local calendar events with end dates and reversible skipped
occurrences; keyboard date navigation. No new permissions or network access.
See [Phase 3](PHASE_3.md) for architecture, limits and implementation milestones.

### Advanced / remaining

Touch-friendly freeform widget positioning/resizing if user research supports it,
import adapters, localization,
Firefox packaging, and optional alarms/notifications for closed-tab timers.
Avoid integrations requiring account credentials until there is a clear need.

## Architecture and stack

Preact provides declarative accessible UI with a small runtime; TypeScript catches
model/API mistakes. Vite builds static, locally bundled assets. Zod validates
untrusted backup and persisted data at runtime. No router, backend, UI framework,
remote fonts, icon CDN, service worker, or content script is needed.

`src/components/`: page shell, clock, search, shortcuts, modal, palette.
`src/widgets/`: lazy optional widget modules and catalog.
`src/settings/`: lazy customization panels and profile management.
`src/services/`: schema, storage, image database, backup, arithmetic, time.
`src/styles/`: design tokens and responsive styles.
`public/`: MV3 manifest and bundled icons.
`tests/`: critical unit and browser/security flows.
`scripts/`: release validation and reproducible archive creation.
`docs/`: product plan, privacy policy, release checklist.

## State and persistence

Small settings/data snapshots live in extension-origin localStorage for fast
synchronous first paint, with strict limits and schema versioning. Writes merge
against the latest snapshot and broadcast via storage events. Browser storage is
not encrypted; users should not store secrets in notes. Simultaneous
writes are last-write-wins, including changes to different fields. Images live in IndexedDB, decoded and re-encoded locally,
with size/count limits. Backups contain personal content and need safe handling.
No browser storage permission is needed. Settings are local, never Chrome Sync.

## UI and navigation

Warm neutral typography, restrained sage accent, quiet gradients and generous
space. A persistent Customize control opens a keyboard-accessible drawer with
Appearance, Widgets, Shortcuts, Profiles, Online and Your data tabs. Reordering supports
drag-and-drop and explicit up/down buttons. Widget widths are grid spans, with
single-column layouts on narrow screens. Ctrl/Cmd+K opens quick actions; `/` focuses
search outside editable controls. Native dialog provides focus isolation and
Escape behavior. Respect reduced motion; maintain visible keyboard focus.

## Privacy, release, and risks

Phase 1 requests zero permissions, runs no background tasks, and only opens chosen
search/shortcut destinations on user action. CSP denies network connections and
remote scripts/images. No unsafe HTML, eval, remote executable code, history,
bookmarks API, or browsing inspection. Custom shortcuts allow HTTP(S) only.

Review Chrome policies before release: single-purpose explanation (customizable
new tab), accurate listing, icon/screenshots, privacy disclosures and published
policy, support contact, developer registration, distribution and store review.
Store approval cannot be guaranteed by tests. Human release gates remain explicit.
Risks: storage quota, malformed imports, concurrent tabs, suspended timers, layout
overflow, photo contrast, browser-specific permissions and third-party changes.
Timers use timestamps and reconcile on visibility; alerts appear when a tab is
open, with no background notification promise. Each milestone runs relevant tests
and the production build; release gates are documented rather than assumed.

References (reviewed 2026-09-09):

- https://developer.chrome.com/docs/extensions/develop/ui/override-chrome-pages
- https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy
- https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions
- https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements
- https://developer.chrome.com/docs/webstore/program-policies/policies
- https://developer.chrome.com/docs/webstore/publish/
