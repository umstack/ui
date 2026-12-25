# Date fields group (items 504–508, 525)

Date: 2026-12-25

## Decision

Implement group `date-fields` across `@umstack/core` and all seven UI adapters (`web`, `react`, `vue`, `svelte`, `solid`, `angular`, `remix`) using plain calendar date arithmetic (`@internationalized/date` `CalendarDate`) with zero local/UTC `Date` shifts:

1. **Item 505 (Multiple separate dates in Calendar):** Extended the existing `CalendarState` and all seven `Calendar` adapters with `selectionMode="multiple"`, `values` / `defaultValues`, `maxSelected`, `onValuesChange` (`um-values-change`, `valuesChange`, `update:values`), and `aria-multiselectable="true"`, rather than creating a duplicate calendar component.
2. **Item 504 (`MonthPicker` / `um-month-picker`):** Standalone 3×4 month-and-year grid backed by `MonthPickerState` + `connectMonthPicker` + `syncMonthPicker`. Canonical value is plain ISO `YYYY-MM`.
3. **Item 525 (`WeekPicker` / `um-week-picker`):** Standalone ISO 8601 week picker (`YYYY-Www`) backed by `WeekPickerState` + `connectWeekPicker` + `syncWeekPicker`. Each grid row is one ISO week, Monday to Sunday, in every locale (`firstDayOfWeek` can change the first column, see below). Week numbers and selection follow exact ISO 8601 rules (including 53-week years such as `2020-W53` and `2026-W53`, opening a week on its Thursday's month so all 7 days remain visible across year transitions).
4. **Item 506 (`DurationField` / `um-duration-field`):** Hours-and-minutes spinbutton field backed by `DurationFieldState` + `connectDurationField` + `syncDurationField` reusing `number-input.css` framing. Synchronizes canonical ISO 8601 (`PT1H30M`) and total integer minutes (`90`), submitting both via `name` and `minutesName`.
5. **Item 507 (`WorkingHours` / `um-working-hours`):** Seven-day schedule editor backed by `WorkingHoursState` + `connectWorkingHours` + `syncWorkingHours`. Models breaks as split shifts with explicit break duration badges, supports closed days, inline "Copy to other days" presets and day selection, overnight shifts past midnight (`end < start`), and weekly circular interval overlap detection (same-day and cross-midnight including Sunday→Monday wrap).
6. **Item 508 (`RepeatRule` / `um-repeat-rule`):** RFC 5545 RRULE editor backed by `RepeatRuleState` + `connectRepeatRule` + `syncRepeatRule` for the supported subset (`FREQ`, `INTERVAL`, `BYDAY`, `BYMONTHDAY`, `BYMONTH`, `UNTIL`, `COUNT`, and `WKST`, which it keeps but does not show). Produces canonical RRULE text, a human-readable sentence in English or Ukrainian (with Ukrainian pluralization), and a bounded preview of the next 5 plain calendar dates (handling month ends, leap years, impossible dates like Feb 30, never-ending rules, and DST transitions).

## Rules set in the review

1. **A stored value is never changed or dropped in silence.** `RepeatRule` submits a rule outside its subset exactly as it came, shows it as a custom rule, and replaces it only when the user picks a frequency. `readRepeatRule` tells `ok`, `empty`, `unsupported`, and `invalid` apart. `DurationField` reports a stored value that is not a whole number of minutes instead of showing an empty field.
2. **No rule means "does not repeat".** `RepeatRule` without a value starts empty, not as a daily rule that nobody chose. An unfinished rule, such as a cleared end date, keeps the last complete value and blocks the form; it never turns into an endless rule.
3. **A week row is an ISO week.** The first version ordered the columns by locale. In a Sunday-first grid one row holds days of two ISO weeks, so a user could press one row and get the week of another. The grid now starts on Monday in every locale. `firstDayOfWeek="sun"` is still possible: the marked days are then the real seven days of the week, over two rows. This choice is easy to change back and waits for the owner.
4. **Days of working hours are closed unless the data opens them.** A day missing from a stored schedule, or an open day with no shifts, is closed. `00:00–00:00` is the whole day, and `24:00` is read as the midnight that ends the day.
5. **Today comes from the browser.** The server renders no "today" mark, because its date can differ from the user's. `today` on `MonthPicker` and `WeekPicker` and `startDate` on `RepeatRule` set it for both sides.
6. **Several dates in `Calendar` have a status line** with the count, the last change, and the limit. A selected date that became unavailable can be removed but not added again. Single mode is unchanged.
7. **One occurrence engine.** `repeatOccurrences` and `repeatOccurrencesBetween` in `@umstack/core` list the dates of a rule, for the preview here and for the scheduling components. `UNTIL` includes its date; the time part of a date-time `UNTIL` is kept in the text but does not affect the dates.
8. **Sentences exist for English and Ukrainian.** Other languages get the English sentence and texts, not a mixture, until the application passes `labels` and `formatSentence`.

## Boundaries and verification limits

- Core logic is framework-independent and adds no new runtime dependency (`@internationalized/date` is already a dependency of `@umstack/core`). Calendar instances and reference dates (`createCalendar('gregory')`, `new CalendarDate(2026, 1, 5)`) are initialized lazily on first call rather than at module top level so non-date consumers tree-shake `@internationalized/date` completely.
- Unit tests and shared cross-adapter contract suites (`packages/core/test-support/*-contract.ts`) verify DOM, keyboard, forms, validation, reset, controlled/uncontrolled ownership, and SSR in jsdom across three time zones (`Europe/Kyiv`, `America/Los_Angeles`, `Pacific/Auckland`).
- Playwright specs (`e2e/date-fields.spec.ts`) and visual scenes (`playground/visual/scenes/*.tsx`) were authored but not executed locally per the group brief (awaiting owner permission for browser runs).
- `scripts/bench/bundle-sizes.json` was left unmodified for the integration step per the shared brief.
