# Chrome Web Store release checklist

Still 0.1.0 is a Phase 1 candidate. Automated checks do not establish store approval.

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

Artifacts: `release/still-0.1.0.zip`, listing images in `release/store-assets/`,
browser evidence in `test-results/`. The ZIP contains only `dist/` contents with
the manifest at its root. Icons and runtime license notices are bundled. No remote
code, source maps, dev server, or node_modules belongs in the ZIP.

## Listing copy

**Name:** Still — A Brand New Tab

**Summary:** A quiet new tab with local-first shortcuts, focus tools, notes, and
thoughtful customization. No tracking. No accounts.

**Description:** Make a little room for your day. Still replaces your new tab with
a calm clock, search, and favorite shortcuts. Add only what helps: tasks, notes,
daily focus, Pomodoro, stopwatch, calculator, calendar, world clocks, or a thought
for the day. Choose light or dark, pick your colors, add your photos, and arrange
widgets. Create profiles for work and downtime. Quick actions put tools a keyboard
shortcut away. Back up your whole space, including photos.

Everything stays on your device. No account, tracking, analytics, or required
permissions. Searches and shortcut visits connect only when you choose to open
them. Weather, online wallpapers and suggestions are not included in this version.
Timers do not send notifications while all Still tabs are closed.

**Single purpose:** Replace the browser’s new-tab page with a user-customizable,
local personal workspace. Every widget and control serves that page.

**Permissions:** None. `chrome_url_overrides.newtab` provides the replacement;
extension-origin storage does not need the Chrome `storage` API permission.

## Publisher/manual gates — not completed automatically

- Verify ownership, desired product name/trademarks, and supported browsers.
- Register/verify the publisher account and required account security.
- Publish `docs/PRIVACY.md` at a stable HTTPS URL. Local-only data still needs
  accurate disclosure; this source file alone is not a hosted policy.
- Verify publisher/support details and that the issue tracker is available to
  users. Replace it if the repository is private.
- Complete dashboard data-use answers consistently with the policy. Disclose local
  content handling and user-triggered navigation. No browsing history, location,
  authentication, or telemetry is collected.
- Inspect generated 1280×800 screenshots and 440×280 promotional tile. Upload
  accurate screenshots and listing assets; provide the 128×128 store icon.
- Manually test stable Chrome on Windows/macOS, 200% zoom, high contrast, keyboard,
  screen readers, system-theme changes and real sleep/resume. Linux Chromium
  automation does not cover those platforms or human usability.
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
