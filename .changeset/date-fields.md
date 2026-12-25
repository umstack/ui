---
"@umstack/core": minor
"@umstack/web": minor
"@umstack/react": minor
"@umstack/remix": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
"@umstack/mcp": patch
---

Add `MonthPicker`, `WeekPicker`, `DurationField`, `WorkingHours`, and `RepeatRule` components plus multi-date selection (`selectionMode="multiple"`) on `Calendar`, backed by plain-calendar-date helpers in `@umstack/core` across all seven adapters.

`Calendar` with several dates shows and announces how many are selected and when `maxSelected` is reached. `RepeatRule` keeps rules it cannot edit unchanged. `@umstack/core` adds `repeatOccurrences` and `repeatOccurrencesBetween` to list the dates of a repeat rule, and `readRepeatRule` to check one.
