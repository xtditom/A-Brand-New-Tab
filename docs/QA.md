# Phase 3 verification

Verified September 10, 2026, with Node 24 on Linux and Playwright Chromium.

- **95 unit tests pass.** Existing arithmetic, timer, schema, backup, color and
  provider-security coverage plus 20 routine/date scenarios: leap days, month
  clamping, civil-day arithmetic, recurrence bounds and exclusions, weekday
  streaks, recent corrections, retention limits, malformed schedules, v1/v2
  migration and routine backup round trips.
- **38 browser scenarios pass.** All 30 Phase 2 scenarios remain green. Eight new
  scenarios cover opt-in habit creation, edits/check-ins, confirmed deletion,
  cross-tab updates, profile draft isolation, recurring event end dates,
  reversible skips, series deletion, keyboard navigation, short-month behavior,
  routine backup/reset/restore, accessible editors, imported IDs and local-midnight
  reconciliation in America/Los_Angeles.
- Axe checks pass in both themes on the default page, settings, online controls,
  palette, widgets and the new routine editors at 360 px. Calendar tests exercise
  roving focus, arrows, Home/End, Page Up/Down and Shift+Page Up. Existing narrow
  screen and reduced-motion coverage remains. Manual screen-reader/platform
  review is still a release gate.
- The actual unpacked MV3 New Tab override loads in Chromium with no required
  permissions. Phase 3 adds no permission or network endpoint. Default/offline
  scenarios observe no external requests; network tests use controlled fixtures.
- Build/typecheck, manifest/CSP/icon validation, formatting and archive integrity
  pass. Dependency audit reports **zero known vulnerabilities**. The initial
  missing test-browser installation was restored; all browser tests then ran.
  Runner NO_COLOR/FORCE_COLOR warnings do not come from application code.
- Complete startup JavaScript graph: **43.0 KiB gzip**; all JavaScript:
  **77.6 KiB gzip**, within the 70/160 KiB budgets. Routine UI and styles are lazy.
- `release/still-0.3.0.zip`: **95,759 bytes**, 38 files, manifest at root, with no
  development dependencies or source maps. SHA-256:
  `7843ec67311c572c63ffaec4ba35281803f34daf2e2ff22c7f5d1cc6c76b185b`.

`release/store-assets/05-routines.png` shows a configured routines-only layout,
with the clock/search/shortcuts hidden and a wide calendar. Its habit/event data
are synthetic fixtures. Earlier screenshots show the minimal default and other
optional tools. `test-results/still-routines-mobile.png` records the mobile layout.
A local performance sample is not a hardware-independent startup guarantee.

Phase 2 live browser provider smoke checks were performed September 9; they are
historical evidence, not repeated live-provider verification for this local-only
phase. The controlled provider regression suite passes for 0.3.0. Browser prompt
mock tests do not replace real permission-prompt acceptance/dismissal checks.

No known critical defect remains from these checks. Store approval is not claimed.
Human gates include provider arrangements for commercial release, hosted privacy
policy, publisher details, platform/assistive technology testing and submission.
See [release checklist](RELEASE.md) and [Phase 3 design](PHASE_3.md). GitHub CI is
configured; local checks alone do not establish a remote CI result.
