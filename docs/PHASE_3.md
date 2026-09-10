# Phase 3 — local routines

## Product plan

Still 0.3.0 adds an optional Habits widget and recurring local calendar events.
The default page stays unchanged. No new dependency, permission, provider or
background process is needed. Freeform layouts, localization, import adapters and
Firefox packaging remain future work, outside this focused release.

## Milestones

1. Add bounded habit and recurrence schemas, pure date calculations and v1/v2
   migrations. Test leap years, month ends, scheduled streaks, limits and backups.
2. Build habit creation/editing, weekday schedules, seven-day check-ins, completion
   counts and streaks. Extend Calendar with repeat rules, optional end date, skipped
   occurrences, whole-series deletion and keyboard date navigation.
3. Exercise persistence, profile isolation, import/export, mobile layout,
   accessibility and existing features. Build, audit, package and push verified code.

## Architecture and behavior

Keep the existing TypeScript/Preact/Vite stack. `services/routines-schema.ts`
validates routine data; `services/dates.ts` handles civil dates without local DST
arithmetic; `services/routines.ts` handles recurrence and habit history. Optional
UI lives in `widgets/habits/` and `widgets/calendar/`. Shared settings remain the
only persistence authority; no separate routine database is introduced.

- Up to 12 habits per profile. Each has a name, start date and selected weekdays.
  Users can correct check-ins for the last seven days. A scheduled-day streak can
  continue while today is still unfinished; missing an earlier scheduled day
  breaks it. Off days do not break streaks. Dates before creation do not count.
- Keep at most 366 check-in dates per habit. A check-in edit removes entries older
  than the rolling 366-day window. Inactive profiles are not rewritten by a
  background retention task. Editing the schedule recomputes history/streaks using
  that schedule; the UI discloses this. Deleting a habit requires confirmation.
- Calendar rules: once, daily, weekdays, weekly, monthly, yearly. Start dates are
  inclusive; optional end dates are inclusive. Monthly events on the 29th–31st
  skip months without that date. Yearly February 29 events occur in leap years.
  All-day events follow the displayed civil date, without timezone conversion.
- A recurring record stores its rule and at most 366 skipped dates. Occurrences
  are calculated for the visible month, never expanded into an unbounded list.
  Skipping one occurrence keeps the series and can be reversed from its date; deleting a series requires an explicit
  choice. The 200-event limit counts series records, not generated occurrences.
- Calendar date buttons use one tab stop. Arrows move by day/week, Home/End move
  within a Monday-first week, Page Up/Down change month with day clamping. Month
  navigation and Today remain ordinary buttons. Date labels include full dates.
- Settings schema becomes version 3; versions 1 and 2 migrate on read without
  rewriting until a successful edit. The storage key and backup envelope remain
  stable. Existing habits/events travel with profiles and backups. Network consent
  is still excluded from backups and revoked before restoration.

## Privacy and release

Habit names, schedules and check-ins are local personal content, potentially
sensitive; they are included in unencrypted backups. Recurring calendar content is
also local. Hiding widgets preserves data. Users can delete habits, events, profiles,
or all data. No health inference, cloud synchronization or external calendar
access is added. The existing Phase 2 provider/commercial-use gates still apply.

Keyboard reference: [WAI calendar keyboard guidance](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/).
This inline calendar is not a modal date-picker dialog; native buttons and a named
group retain their semantics. Automated accessibility checks complement manual
screen-reader/platform release testing.
