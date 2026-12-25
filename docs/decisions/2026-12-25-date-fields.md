# Date fields group (items 504–508, 525)

Date: 2026-12-25

## Decision

Implement group `date-fields` across `@umstack/core` and all seven UI adapters (`web`, `react`, `vue`, `svelte`, `solid`, `angular`, `remix`) using plain calendar date arithmetic (`@internationalized/date` `CalendarDate`) with zero local/UTC `Date` shifts:

1. **Item 505 (Multiple separate dates in Calendar):** Extended the existing `CalendarState` and all seven `Calendar` adapters with `selectionMode="multiple"`, `values` / `defaultValues`, `maxSelected`, `onValuesChange` (`um-values-change`, `valuesChange`, `update:values`), and `aria-multiselectable="true"`, rather than creating a duplicate calendar component.
2. **Item 504 (`MonthPicker` / `um-month-picker`):** Standalone 3×4 month-and-year grid backed by `MonthPickerState` + `connectMonthPicker` + `syncMonthPicker`. Canonical value is plain ISO `YYYY-MM`.
3. **Item 525 (`WeekPicker` / `um-week-picker`):** Standalone ISO 8601 week picker (`YYYY-Www`) backed by `WeekPickerState` + `connectWeekPicker` + `syncWeekPicker`. Grid columns follow the locale's first weekday (`locale` / `firstDayOfWeek`), while week numbers and selection follow exact ISO 8601 rules (including 53-week years such as `2020-W53` and `2026-W53`, opening a week on its Thursday's month so all 7 days remain visible across year transitions).
4. **Item 506 (`DurationField` / `um-duration-field`):** Hours-and-minutes spinbutton field backed by `DurationFieldState` + `connectDurationField` + `syncDurationField` reusing `number-input.css` framing. Synchronizes canonical ISO 8601 (`PT1H30M`) and total integer minutes (`90`), submitting both via `name` and `minutesName`.
5. **Item 507 (`WorkingHours` / `um-working-hours`):** Seven-day schedule editor backed by `WorkingHoursState` + `connectWorkingHours` + `syncWorkingHours`. Models breaks as split shifts with explicit break duration badges, supports closed days, inline "Copy to other days" presets and day selection, overnight shifts past midnight (`end < start`), and weekly circular interval overlap detection (same-day and cross-midnight including Sunday→Monday wrap).
6. **Item 508 (`RepeatRule` / `um-repeat-rule`):** RFC 5545 RRULE editor backed by `RepeatRuleState` + `connectRepeatRule` + `syncRepeatRule` for the supported subset (`FREQ`, `INTERVAL`, `BYDAY`, `BYMONTHDAY`, `BYMONTH`, `UNTIL`, `COUNT`). Produces canonical RRULE text, a human-readable sentence in English or Ukrainian (with Ukrainian pluralization), and a bounded preview of the next 5 plain calendar dates (handling month ends, leap years, impossible dates like Feb 30, never-ending rules, and DST transitions).

## Boundaries and verification limits

- Core logic is framework-independent and adds no new runtime dependency (`@internationalized/date` is already a dependency of `@umstack/core`). Calendar instances and reference dates (`createCalendar('gregory')`, `new CalendarDate(2026, 1, 5)`) are initialized lazily on first call rather than at module top level so non-date consumers tree-shake `@internationalized/date` completely.
- Unit tests and shared cross-adapter contract suites (`packages/core/test-support/*-contract.ts`) verify DOM, keyboard, forms, validation, reset, controlled/uncontrolled ownership, and SSR in jsdom across three time zones (`Europe/Kyiv`, `America/Los_Angeles`, `Pacific/Auckland`).
- Playwright specs (`e2e/date-fields.spec.ts`) and visual scenes (`playground/visual/scenes/*.tsx`) were authored but not executed locally per the group brief (awaiting owner permission for browser runs).
- `scripts/bench/bundle-sizes.json` was left unmodified for the integration step per the shared brief.
