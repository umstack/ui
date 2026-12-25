# Schedules group: EventCalendar, Timetable, AgendaList, GanttChart, ResourcePlanner

Date: 2026-12-25

## Decision

Implemented items 535–539 across `@umstack/core` and all seven adapters (`web`, `remix`, `react`, `vue`, `svelte`, `solid`, `angular`), backed by a shared framework-independent event layout engine (`packages/core/src/event-layout.ts`).

### Architecture & boundaries

1. **Shared event layout (`packages/core/src/event-layout.ts`)**:
   - Built on `@internationalized/date` (already a direct dependency of `@umstack/core`), adding zero new runtime dependencies.
   - Handles overlapping timed clusters with greedy lane packing and `laneSpan` expansion (`layoutDayEvents`), multi-day all-day track packing (`layoutAllDayEvents`), overnight event splitting across midnight without ghosting exact-midnight endings, DST-aware day bounds and hour slots (23h spring-forward, 25h fall-back with `isRepeated`), configurable `firstDayOfWeek`, leap-year and year-end month grids (`buildMonthGrid`), agenda day grouping (`groupEventsByDay`), and resource double-booking conflict lanes (`layoutResourceAllocations`).
   - Repeat/recurrence rules (item 508) are intentionally left to the `date-fields` group; consumers pass expanded occurrences into `events` / `allocations`.

2. **Controller-rendered DOM across all 7 adapters**:
   - Each schedule component (`EventCalendarController`, `TimetableController`, `AgendaListController`, `GanttChartController`, `ResourcePlannerController`) mounts inside a semantic `<section>` owned by each adapter (matching the `DiffViewerController` pattern). The controllers share `ScheduleController` (`schedule-controller.ts`).
   - A controller describes its elements with `view-node.ts`. The same description is the HTML of the server, so a schedule is readable before scripts run, and the browser takes over those elements. Server and browser can be in different time zones; the browser corrects the hours.
   - Later on the same day: `view-node.ts` and its HTML strings are gone, because Trusted Types blocked them in the browser. The schedules use `view.ts`. See [one view module](2026-12-25-umstack-250-ideas.md#one-view-module-instead-of-three-done).
   - This guarantees identical semantic HTML, ARIA names/announcements (`Announcer`), RTL horizontal arrow handling (`inlineArrowStep`), pointer drag, keyboard move mode, and button/menu alternatives across Web Components, Remix 3, React, Vue, Svelte, Solid, and Angular, while keeping each adapter bundle under ~1.5 kB gzipped and isolated to its own CSS file.
   - Every drag operation (event reschedule, lesson cell move, Gantt bar shift/resize, resource allocation move) exposes three equivalent inputs: pointer drag, keyboard lift-and-arrow handle (`Space`/`Enter` + Arrow keys + `Escape` cancel), and an explicit `role="menu"` of action buttons.
   - Controlled owner model: data updates (`onEventMove`, `onEntryMove`, `onTaskChange`, `onAllocationMove`) request changes without mutating owner data; pure helpers (`moveScheduleEvent`, `moveTimetableEntry`, `updateGanttTask`, `moveResourceAllocation`) apply accepted updates cleanly.

3. **Angular `allowMove` flag on `UmAgendaList`**:
   - Because Angular `output()` cannot inspect whether a consumer bound `(eventMove)`, `UmAgendaList` exposes `[allowMove]` (matching `UmTableColumn`'s `[sortButton]` convention) to opt into rendering day-shift buttons.

### Changes made in the review

- **Answer to a move.** An owner that leaves its data as it is refuses the move: the item is back in its place, and after 150 ms this is announced. A handler can return a promise or call `move.waitUntil(promise)`; the item then stays in its new place until the promise settles, and the owner's data decides. This is the behaviour of Kanban, with one difference: these moves are requests in every adapter, so there is no version that changes its own data.
- **Clock changes.** A row of the week grid is a clock hour. A pointer drops at the clock time under it. An event within one day keeps its real length, and an event over midnight keeps its clock times. A local time cannot name the second of two equal hours, so steps go past it; offset, UTC and zoned times reach it.
- **All-day events** use the days as they are written, in every time zone.
- **Hours outside the window** appear when an event needs them, instead of hiding the event.
- **Timetable.** Two entries of one room are a conflict only in the same week. Entries with the same title and teacher are one joint lesson. Conflicts of teachers and groups are not checked. Below 640 px the table becomes a list by day.
- **Gantt chart.** A finish-to-start successor that starts on the last day of its predecessor overlaps it, because dates include their whole day; a milestone may share the day. More than 400 ticks move the header to the next larger unit.
- **Keyboard.** Each schedule has one place in the tab order, and arrow keys go between items.

## Verification limits

- Unit tests (`event-layout.test.ts`, `schedules.test.ts`) and five shared cross-adapter contract suites (`*-contract.ts`) run in Node/jsdom across all seven adapters, plus server HTML in the six framework adapters and hydration in React, Vue, Svelte, and Remix. Solid hydration was not run, and Angular only pretends to be on a server, because `@angular/platform-server` is not installed.
- Playwright browser specs (`e2e/schedules.spec.ts`) and visual scenes (`playground/visual/scenes/{event-calendar,timetable,agenda-list,gantt-chart,resource-planner}.tsx`) are authored but **not executed** in this session because browser runs require explicit owner approval.
