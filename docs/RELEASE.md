# Chrome Web Store release checklist

Still 0.3.0 is a Phase 3 candidate. Automated checks do not establish store approval.

## Reproducible technical gate

```sh
npm ci
npm run format:check
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
npm audit --audit-level=high
npm run package
```

Artifacts: `release/still-0.3.0.zip`, listing images in `release/store-assets/`,
browser evidence in `test-results/`. The ZIP contains only `dist/` contents with
the manifest at its root. Icons and runtime license notices are bundled. No remote
code, source maps, dev server, or node_modules belongs in the ZIP.

## Listing copy

**Name:** Still — A Brand New Tab

**Summary:** A quiet new tab with local-first shortcuts, focus tools, notes, and
thoughtful customization. No tracking. No accounts.

**Description:** Make a little room for your day. Still replaces your new tab with
a calm clock, search, and favorite shortcuts. Add only what helps: tasks, notes,
daily focus, habits, Pomodoro, stopwatch, calculator, recurring local calendar
events, world clocks, or a thought
for the day. Choose light or dark, pick your colors, add your photos, and arrange
widgets. Create profiles for work and downtime. Quick actions put tools a keyboard
shortcut away. Back up your whole space, including photos.

Your notes and tasks stay on your device. No account, tracking, analytics or
required permissions. Optional weather, Wikipedia topic suggestions and Commons
wallpapers connect only after separate consent; Online settings explain each
provider and the information sent. Searches and shortcut visits navigate on demand.
Timers do not send notifications while all Still tabs are closed.

**Single purpose:** Replace the browser’s new-tab page with a user-customizable,
local personal workspace. Every widget and control serves that page.

**Permissions:** None required. Optional geolocation supports a one-time location
reading; optional host access covers six exact weather/Wikimedia hosts. Each
connection is enabled separately. See [Phase 2](PHASE_2.md) for the exact hosts and
justifications. `chrome_url_overrides.newtab` supplies the replacement; local
storage does not require the Chrome `storage` API permission.

## Publisher/manual gates — not completed automatically

- Verify ownership, desired product name/trademarks, and supported browsers.
- Resolve Open-Meteo provider terms for the intended distribution. Its free endpoint
  is noncommercial; commercial release requires an appropriate provider arrangement.
- Recheck Commons licenses and attribution, provider API availability and policies.
- Register/verify the publisher account and required account security.
- Publish `docs/PRIVACY.md` at a stable HTTPS URL. Local-only data still needs
  accurate disclosure; this source file alone is not a hosted policy.
- Verify publisher/support details and that the issue tracker is available to
  users. Replace it if the repository is private.
- Complete dashboard data-use answers consistently with the policy. Disclose local
  content handling, optional rounded location transmission, typed suggestion text,
  image downloads and user-triggered navigation. No browsing history, accounts or
  telemetry. Match every dashboard answer to the published privacy policy.
- Inspect generated 1280×800 screenshots and 440×280 promotional tile. Upload
  accurate screenshots and listing assets; provide the 128×128 store icon.
- Manually test stable Chrome on Windows/macOS, 200% zoom, high contrast, keyboard,
  screen readers, system-theme changes and real sleep/resume. Linux Chromium
  automation does not cover those platforms or human usability.
- Manually exercise real optional permission prompts: accept, deny, dismiss, revoke
  in Chrome, re-enable, and one-time location denial. Confirm v1-to-v2 upgrades keep
  existing data and do not enable any connection. Also check v1/v2-to-v3 upgrades,
  leap-day/month-end recurrence, local-date changes, habit correction and routine backups. Test provider outages and offline rotation.
- Verify install/update/uninstall, extension conflicts/new-tab ownership, data
  removal, long content, disk-full behavior and backup safety.
- Upload the tested ZIP, resolve dashboard validation, select distribution, submit
  for review, and address feedback. No publishing was performed here.

## Policy sources

Reviewed September 9, 2026; recheck before submission:

- [MV3 code requirements](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements)
- [Permissions](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions)
- [CSP](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy)
- [Local data and privacy FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)
- [Listing and assets](https://developer.chrome.com/docs/webstore/cws-dashboard-listing/)
- [Publishing](https://developer.chrome.com/docs/webstore/publish/)
