# Engineering notes

## Startup and isolation

`main.tsx` renders after reading a bounded, validated version-3 local snapshot (versions 1 and 2 migrate on read).
Default profile IDs are deterministic so fresh tabs agree. Preact escapes user
content; no innerHTML. The build validator measures the entire static import
graph, not just the entry file. Size measurements are not universal startup times.

Optional widgets/settings are separate local chunks. No remote resources, polling,
worker, or analytics startup in the default configuration. Animations are opt-out and reduced-motion aware.
No opacity fade delays readable first paint. Hidden tabs stop timer ticks.

## Persistence contract

`store.ts` owns state, write errors, recovery protection and storage-event updates.
Mutations read the newest snapshot, transform, validate, persist, then notify
subscribers. Failed writes preserve saved state and show an error. Corrupt/future
data locks writes; raw recovery export and explicit reset/restore remain available.
No silent destructive migration.

LocalStorage has no multi-operation transaction across windows. Simultaneous writes
are last-write-wins, including changes to different fields. Sequential changes
merge against the newest snapshot. Collaborative editing is out of scope.

Limits: 8 profiles; per profile 40 shortcuts, 100 tasks, 20,000 note characters,
200 event/series records, 12 habits, 6 zones and 6 photos. Each habit has at most
366 completion dates; a series has at most 366 skipped dates. Backups: 40 MB. Images: JPG/PNG/WebP, 5 MB,
32 megapixels, re-encoded to max 2560 pixels on the long edge and 512 KiB per photo.
Complex images are downscaled further to keep every full backup importable. SVG uploads are
excluded. Backups validate references and unique IDs before staging new photos.
Failed restoration removes staged blobs; existing photos are never overwritten.
Unused old blobs are cleared by full reset. Reset writes settings before clearing
IndexedDB, so a failed settings write does not destroy existing photos.

## Security boundaries

- MV3 new-tab override only. No required permissions; six optional provider hosts and one-time geolocation.
- `script-src 'self'`, six exact HTTPS connect origins, `object-src 'none'`, `base-uri 'none'`.
- Inline styles support validated CSS tokens. Inline scripts, eval, remote
  executable code and object embedding are blocked.
- Images are packaged files or local blob/data resources; no HTTP image URLs.
- Shortcut URLs require HTTP(S) without credentials. Bare domains receive HTTPS.
  Search navigation encodes the query.
- Arithmetic parser is bounded, has no globals, and never executes code.
- Restore, profile deletion and full reset have explicit inline confirmation.
- Dependency versions are resolved in `package-lock.json`; CI uses `npm ci`.

## Timers and time

Timers save remaining/elapsed milliseconds plus a start timestamp. Sleeping or
closing the tab does not pause elapsed wall time. Reopening reconciles the display.
Pausing stores a baseline. Stopwatch caps at 24 hours. Backward system-clock
movement is clamped; manual clock changes can affect durations. No closed-tab
alerts/alarms. Pomodoro phases start manually. Daily thoughts use local dates.

## Extending the system

Add a widget ID/schema, defaults, catalog entry and lazy module mapping. Keep
provider services separate. Before networking, amend the plan, disclosures,
permissions, cache/retry/error semantics, deletion controls and CSP. Increment
schema versions for incompatible changes and add migrations with boundary tests
before rewriting snapshots. Keep earlier ZIPs/backups for upgrade/rollback testing.

## Optional connections

See [Phase 2 architecture](PHASE_2.md) for consent, permission, provider, caching,
cancellation and restore contracts. The storage key remains `still.settings.v1`
for installed-user continuity, while its payload version is 3. Unknown future
versions remain locked for recovery. Backup envelope version remains 1 and accepts
version-1, version-2 or version-3 settings. Migration itself does not rewrite the source.

The extension browser is the permission authority. Vite preview has no extension
permission API and uses the same explicit local consent plus CSP and fetch
allowlists. Permission-denial/revocation browser tests inject a typed Chrome API
mock; the real unpacked extension is separately smoke-tested. Real Chrome prompt
acceptance/dismissal remains a manual platform release gate.

## Local routines

Civil dates use bounded ISO dates and UTC component arithmetic to avoid DST
interval errors. Recurrences are calculated for displayed dates; never expand an
indefinite series. Habit streaks scan at most 366 days per habit. The selected
profile owns all routine content. Widget instances are keyed by profile plus widget
ID, so drafts and calendar selections do not leak between profiles. See
[Phase 3](PHASE_3.md) for detailed behavior and retention rules.
