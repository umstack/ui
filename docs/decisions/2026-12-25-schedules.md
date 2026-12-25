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
   - Each schedule component (`EventCalendarController`, `TimetableController`, `AgendaListController`, `GanttChartController`, `ResourcePlannerController`) mounts inside a semantic `<section>` owned by each adapter (matching the `DiffViewerController` pattern).
   - This guarantees identical semantic HTML, ARIA names/announcements (`Announcer`), RTL horizontal arrow handling (`inlineArrowStep`), pointer drag, keyboard move mode, and button/menu alternatives across Web Components, Remix 3, React, Vue, Svelte, Solid, and Angular, while keeping each adapter bundle under ~1.5 kB gzipped and isolated to its own CSS file.
   - Every drag operation (event reschedule, lesson cell move, Gantt bar shift/resize, resource allocation move) exposes three equivalent inputs: pointer drag, keyboard lift-and-arrow handle (`Space`/`Enter` + Arrow keys + `Escape` cancel), and an explicit `role="menu"` of action buttons.
   - Controlled owner model: data updates (`onEventMove`, `onEntryMove`, `onTaskChange`, `onAllocationMove`) request changes without mutating owner data; pure helpers (`moveScheduleEvent`, `moveTimetableEntry`, `updateGanttTask`, `moveResourceAllocation`) apply accepted updates cleanly.

3. **Angular `allowMove` flag on `UmAgendaList`**:
   - Because Angular `output()` cannot inspect whether a consumer bound `(eventMove)`, `UmAgendaList` exposes `[allowMove]` (matching `UmTableColumn`'s `[sortButton]` convention) to opt into rendering day-shift buttons.

## Verification limits

- Unit tests (`event-layout.test.ts`, `schedules.test.ts`) and five shared cross-adapter contract suites (`*-contract.ts`) run in Node/jsdom across all seven adapters, plus React SSR hydration.
- Playwright browser specs (`e2e/schedules.spec.ts`) and visual scenes (`playground/visual/scenes/{event-calendar,timetable,agenda-list,gantt-chart,resource-planner}.tsx`) are authored but **not executed** in this session because browser runs require explicit owner approval.
