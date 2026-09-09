# Phase 1 verification

Verified September 9, 2026, with Node 24 on Linux and Playwright Chromium.

- 48 unit tests: safe arithmetic, time recovery, URL/schema validation, malformed
  backups, limits, profile references, and custom-accent foreground selection.
- 16 browser scenarios: default offline behavior, engine navigation, shortcuts,
  widget persistence/reordering/resizing, profiles and multi-tab updates, timers,
  calendar/world clocks, keyboard/focus behavior, light/dark accessibility, mobile
  overflow, reduced motion, bad storage, quota failures, backup import confirmation,
  large-photo optimization/backup restoration, CSP and actual MV3 override loading.
- Automated axe scans pass on both default themes, all settings sections, command
  palette and enabled widgets. Narrow-screen coverage includes 320 px with 120%
  text and seconds enabled. This does not replace manual screen-reader testing.
- Production typecheck/build, CSP/manifest/icon checks, formatting and archive
  verification pass. npm audit reports zero known vulnerabilities in the resolved
  tree at the time checked. GitHub CI is configured; no remote CI run is claimed.
- Complete initial static JavaScript graph: approximately 38.3 KiB gzip. All
  JavaScript: approximately 57.3 KiB gzip. Production ZIP: approximately 71 KiB.
- No external requests observed on the default page. Deliberate test fetches are
  denied by the production CSP. Search navigation is intercepted in tests.

`release/store-assets/performance-sample.json` captures one local preview sample;
it is not a performance guarantee for installed extensions or other hardware.
Store screenshots and the promotional tile are generated from local code. Sample
notes/tasks shown in listing images are explicitly test fixtures, not real data.

Known scope limits and remaining human release gates are documented in
[README](../README.md), [engineering notes](ENGINEERING.md), and
[release checklist](RELEASE.md). Phase 2 integrations are not implemented or claimed.
