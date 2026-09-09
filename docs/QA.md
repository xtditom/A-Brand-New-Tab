# Phase 2 verification

Verified September 9, 2026, with Node 24 on Linux and Playwright Chromium.

- **75 unit tests pass:** arithmetic, timers, URL/schema validation, backups,
  accent contrast, v1 migration, consent/grant denial, pending-grant reset races,
  host/path allowlists, credentials/referrer/redirect policy, bounded streams,
  timeout, rate limits, sensitive-shaped suggestion input, coordinate rounding,
  forecast validation, plain attribution, license checks and stable rotation.
- **30 browser scenarios pass:** all 16 original regression scenarios plus 14
  online/privacy scenarios. Coverage includes zero requests by default and on
  permission denial; cache reuse across tabs; stale/offline forecast; approximate
  location and denial; provider permission removal; in-flight cancellation;
  suggestion debounce, stale results and keyboard selection; v1 upgrade;
  backup restore disabling connections; malformed forecasts; wallpaper licenses,
  local blobs, corrupted-cache rejection, offline rotation and cache deletion.
- Automated axe scans pass on both default themes, all six settings sections,
  enabled Online controls in both themes at 360 px, command palette, widgets,
  suggestion list and wallpaper credit. Narrow-screen regression coverage includes
  320 px with 120% text and seconds enabled. Manual screen-reader review remains.
- The actual unpacked MV3 override loads in Chromium with no required permissions.
  Automated prompt denial/removal tests inject a Chrome permission API mock;
  real permission prompt acceptance/dismissal on supported platforms remains a
  manual release gate. The mock does not establish Chrome Web Store approval.
- Live browser smoke checks passed against Open-Meteo city lookup and forecasts,
  English Wikipedia suggestions, and Commons metadata plus a thumbnail download.
  These checks used sample Lisbon/astronomy data and exercised actual CORS/CSP.
  Automated CI provider tests use controlled responses and make no live provider calls.
- Typecheck/build, manifest/CSP/icon checks, formatting and archive validation pass.
  Dependency audit reports **zero known vulnerabilities** in the resolved tree.
  Expected runner warnings concern NO_COLOR/FORCE_COLOR, not application code.
- Complete initial static JavaScript graph: **42.4 KiB gzip**; all JavaScript:
  **72.7 KiB gzip**, under the 70/160 KiB budgets respectively.
- `release/still-0.2.0.zip`: **89,623 bytes**, 35 files, manifest at archive root,
  no source maps or development dependencies. SHA-256:
  `28c753586030a94a48bbc7d9b10f0d709c96a49e06199679917ed55e91fa66fb`.

`release/store-assets/performance-sample.json` captures one local preview sample;
it is not a performance guarantee on other hardware. Store screenshots remain
accurate images of the default and optional offline workspace. Online browser
screenshots use synthetic fixtures. Live smoke evidence is temporary and is not a
store asset. No remote CI result is inferred from local test results.

No known critical defect remains from these checks. This is bounded test evidence,
not a claim of complete correctness or store approval. Provider arrangements for
commercial release, hosted privacy policy, publisher details, platform/assistive
technology review and store submission remain documented in the
[release checklist](RELEASE.md). See [Phase 2](PHASE_2.md) for network limitations.
