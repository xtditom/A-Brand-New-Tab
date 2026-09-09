# Phase 2 — connections under user control

September 9, 2026 · Still 0.2.0

## Product scope and roadmap

Preserve the minimal offline default. Add three independently enabled connections
in **Customize → Online**: weather, Wikipedia topic suggestions, and Commons
wallpapers. No new account, analytics, required permission, background worker, or
runtime dependency. This completes the network phase of the product roadmap;
freeform layout, localization, recurring events, and Firefox remain Advanced work.

Implementation milestones:

1. Version-2 settings with a non-destructive version-1 migration, separate device
   consent, optional permission grants, allowlisted request transport and bounded cache.
2. Weather city/location setup and widget, debounced search topics, licensed photo
   rotation, disclosure UI, attribution, revoke controls, and backup/reset integration.
3. Migration/security/provider unit tests; browser tests for permission, cache,
   cancellation, keyboard, responsive, restore and accessibility behavior; live
   provider smoke checks; release documentation and packaging.

The stack remains TypeScript, Preact, Vite and Zod. Provider code lives in
`src/services/network`; online UI and weather are lazy modules. The small
`connections.ts` module is shared with the default search component so consent
changes propagate immediately without loading provider code until used.

## Provider decision

| Feature     | Provider                                               | Data transmitted after consent                                                                   | Cache / behavior                                                                                          |
| ----------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Weather     | Open-Meteo forecast and geocoding; GeoNames city names | Submitted city, then coordinates rounded to two decimal places; IP and ordinary request metadata | 30-minute forecast cache; stale results displayed for at most 24 hours; up to 8 locations                 |
| Suggestions | English Wikipedia OpenSearch                           | Eligible input after a 400 ms pause; IP and ordinary request metadata                            | Up to 20 responses in memory, at most 5 minutes; cleared when suggestion UI unmounts; no disk query cache |
| Wallpapers  | Wikimedia Commons imageinfo and image hosts            | Curated file identifier and image request; IP and ordinary request metadata                      | Three local blobs, each at most 512 KiB; refresh after 7 days, offline fallback up to 30 days             |

Open-Meteo's free endpoint is for **noncommercial use**, with limits and no uptime
SLA. A commercial distribution needs an appropriate provider arrangement before
release; this implementation does not contain a paid API key or proxy. Review
[terms](https://open-meteo.com/en/terms) and [pricing](https://open-meteo.com/en/pricing)
for the publisher's use case. Forecast data attribution uses CC BY 4.0.

Wikipedia provides topic completion, not general search-engine autocomplete.
The selected topic still goes to the user's chosen engine. URL/email-like and
long numeric input is skipped; this heuristic cannot identify all sensitive text.
Provider retention is governed by the
[Wikimedia privacy policy](https://foundation.wikimedia.org/wiki/Policy:Privacy_policy).

The photo collection contains Fronalpstock (Hannes Röst, CC BY-SA 3.0), Winter in
Tatry Mountains (Radek Kucharski, CC BY 4.0), and Chola Valley (Vyacheslav Argenberg,
CC BY 4.0). Metadata is verified before each new download; unknown licenses,
missing attribution, additional restrictions, non-landscape images, unsafe hosts,
and invalid payloads are rejected. Author, title, source, license link and changes
are visible. Resized/cropped images retain their image license. Provider HTML is
converted to text without injecting it into the DOM. Thumbnail tracking query
parameters are removed. The collection is intentionally small and curated.

## Consent and security contract

- Required permissions: none. Optional hosts are exactly `api.open-meteo.com`,
  `geocoding-api.open-meteo.com`, `en.wikipedia.org`, `commons.wikimedia.org`,
  `upload.wikimedia.org`, and `thumb.wikimedia.org`, HTTPS only.
- `geolocation` is optional and requested only from the separate one-time action.
  City lookup never requests location access. Browser location acquisition can use
  the browser vendor's service. Precise coordinates are never stored or sent by
  Still; rounded coordinates remain potentially identifying.
- Device consent is `still.connections.v1`, separate from profile settings and
  never included in backup/import. Every request checks consent and Chrome grants,
  including after asynchronous work. A pending grant cannot undo a concurrent reset.
- Disable cancels active provider requests, removes its permission and clears its
  persistent cache. Other tabs react through storage and permission events. Errors
  in permission removal do not prevent attempting cache deletion.
- Backup restore stages and validates images first, then turns all connections off
  and clears online caches before replacing settings. Failure preserves old settings
  and rolls back staged images. Connections can remain off after a failed restore;
  re-enabling requires the user's action. Reset also revokes before replacing data.
- Fetch uses omitted credentials, no referrer, no redirects, no HTTP cache, a
  10-second deadline, fixed host/path allowlists, JSON MIME/schema checks and a
  streaming byte bound. JSON is limited to 256 KiB; incoming photos to 5 MiB.
  429/503 responses establish a per-tab cooldown, honoring Retry-After within
  1 minute–24 hours; there are no automatic retry loops.
- IndexedDB feature locks serialize forecast/image fetches across tabs and bound
  cache entries. Cached payloads are revalidated before use. Cache entries are
  local, unencrypted and retained until eviction, disable/reset, storage clearing
  or uninstall; a display expiry does not promise timed physical deletion.
- Weather and wallpaper work only in visible New Tab pages; no closed-tab activity.
  Stale requests are aborted on unmount, profile/location change, visibility change
  or revocation. Offline photos use a validated saved landscape or the local gradient.

## Sources reviewed

- [Optional Chrome permissions](https://developer.chrome.com/docs/extensions/reference/api/permissions)
- [Open-Meteo forecast API](https://open-meteo.com/en/docs)
- [Open-Meteo geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- [Wikipedia OpenSearch](https://www.mediawiki.org/wiki/API:Opensearch)
- [Commons image metadata API](https://www.mediawiki.org/wiki/API:Imageinfo)
- [Wikimedia browser API identification](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy)
- [Commons reuse and attribution](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia)

See [QA](QA.md) for evidence and [release checklist](RELEASE.md) for remaining gates.
