# Still privacy policy

Effective date: September 10, 2026 · Applies to Still 0.3.0

Still replaces your new-tab page with a customizable personal workspace. It does
not operate a server, require an account, or include advertising, analytics,
tracking pixels, or telemetry. The publisher does not receive your settings or
widget content through the extension and does not sell that content.

## Data stored on your device

Preferences, profiles, greetings, shortcuts, notes, tasks, focus entries, local
calendar events (including recurrence rules and skipped dates), habit names,
weekday schedules, check-in dates, time zones, timers and optional weather locations are stored in
extension-origin local storage. Device connection consent is stored separately.
Your uploaded photos are decoded, resized and re-encoded locally in IndexedDB.
Original files are not changed or uploaded. Still does not use Chrome Sync.
Storage and exported backups are not encrypted; avoid storing secrets in notes.

## Searches and visits

Submitting a search navigates to your selected engine with your query. Opening a
shortcut or provider/credit link visits that site. Destinations receive ordinary
connection information, including your IP address, and may receive their existing
cookies. Their policies apply. Still suppresses referrer information on navigation.

Typing in search makes no network requests unless you enable suggestions.
No remote executable code, fonts, or favicons are loaded.

## Optional online connections

**Customize → Online** explains each connection before you enable it. All are off
by default. Consent applies to this device across profiles. Chrome asks for the
specific provider hosts when you enable a feature; this grant is additional to
Still's local consent. Network requests omit cookies and referrers. Providers
still receive your IP address and ordinary connection metadata.

- **Weather:** Submitted city names go to Open-Meteo's geocoding API. Forecast
  requests send latitude and longitude rounded to two decimal places to
  Open-Meteo. City names use GeoNames data. A separate one-time location button
  requests browser geolocation; the browser may use its vendor's location service.
  Still never saves or transmits the precise coordinate reading, does not watch
  your location, and releases the extension location permission after the reading.
  Rounded coordinates can still identify an area and are not anonymous.
  See [Open-Meteo terms and privacy](https://open-meteo.com/en/terms).
- **Wikipedia suggestions:** Eligible input is sent to English Wikipedia after
  a 400 ms pause. URL/email-like text and long numeric sequences are skipped,
  but other sensitive text could be sent. Suggestions are Wikipedia topics;
  submitting still searches with your selected engine. Up to 20 responses are
  held briefly in memory (at most 5 minutes) and cleared when the suggestion UI
  closes. Query suggestions are never saved to disk by Still.
- **Commons wallpapers:** Wikimedia Commons receives requests for curated image
  metadata and images. No search text, location, notes or tasks are sent. Photos
  are resized locally and displayed as local blobs with author/source/license
  attribution. Wikimedia's image hosts include upload.wikimedia.org and
  thumb.wikimedia.org.

Wikipedia and Commons follow the
[Wikimedia privacy policy](https://foundation.wikimedia.org/wiki/Policy:Privacy_policy).
Provider-side retention is governed by their policies. Disabling cannot recall
information already received by a provider.

## Access and background activity

Still has no required extension permissions. Optional permissions cover only the
six documented provider hosts and one-time geolocation. It never inspects browsing
history, browser bookmarks, other tabs, visited pages or website content. No
background script, telemetry or diagnostic reporting runs. Weather and wallpaper
requests run only while a Still page is visible. There are no closed-tab timers,
notifications or background wallpaper downloads.

## Retention, backup and deletion

Profile data stays until changed/deleted, reset, cleared with browser storage or
uninstalled. Hiding a widget preserves its content. Appearance reset preserves
uploaded photos. Deleting a profile removes its settings/content; unreferenced
photo blobs can remain until a full reset. Files on your computer are unaffected.

Each profile supports up to 12 habits with at most 366 check-in dates each.
Editing a check-in trims entries outside the latest 366 calendar days. Inactive
profiles are not automatically rewritten; records can remain until an edit,
deletion or reset. Streaks and progress are calculated locally from your records.
Recurring events store at most 366 skipped dates per series, until restored or
deleted. None of this content is sent to a provider.

The online cache holds at most eight forecast locations and three resized photos
of at most 512 KiB each. Forecasts refresh after 30 minutes and can be shown stale
for up to 24 hours. Wallpaper cache refreshes after 7 days and can be shown offline
for up to 30 days. These are display limits; entries remain on disk until eviction,
connection disable, reset, storage clearing or uninstall. No background deletion
job runs. Removing a saved weather location also clears the forecast cache.

Disabling a connection cancels in-flight requests, removes provider permissions
and clears its cache. **Your data → Reset everything** turns connections off and
clears profile content, local photos and online caches. Failures are reported;
if Chrome permissions cannot be removed, remove access in Chrome's extension settings.

**Export backup** includes current profiles, habit history, recurring events, saved weather locations and uploaded
photos. Connection consent and downloaded online photos are excluded. Import is
local, validated and requires confirmation. Restore turns all connections off and
clears online caches before applying imported settings; online features need fresh
consent. A recovery export preserves raw settings for manual repair. Keep exported
files private: Still cannot remove copies you keep or share.

## Changes and support

Update this policy and store disclosures when data handling changes. For questions,
use the [support issue tracker](https://github.com/xtditom/A-Brand-New-Tab/issues).
Issues are public: do not attach private notes, locations, backups or personal data.
