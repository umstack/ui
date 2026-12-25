<script lang="ts">
  import { untrack } from 'svelte'
  import type {
    AgendaListOptions,
    EventCalendarOptions,
    GanttChartOptions,
    ResourcePlannerOptions,
    TimetableOptions,
  } from '@umstack/core'
  import { AgendaList } from '../src/agenda-list.js'
  import { EventCalendar } from '../src/event-calendar.js'
  import { GanttChart } from '../src/gantt-chart.js'
  import { ResourcePlanner } from '../src/resource-planner.js'
  import { Timetable } from '../src/timetable.js'

  type Kind = 'event-calendar' | 'timetable' | 'agenda-list' | 'gantt-chart' | 'resource-planner'
  type AnyOptions = EventCalendarOptions | TimetableOptions | AgendaListOptions | GanttChartOptions | ResourcePlannerOptions

  let { kind, initial }: { kind: Kind; initial: AnyOptions } = $props()
  let current: AnyOptions = $state.raw(untrack(() => initial))
  export function update(next: Partial<AnyOptions>) { current = { ...current, ...next } }
</script>

{#if kind === 'event-calendar'}
  <EventCalendar {...current as EventCalendarOptions} />
{:else if kind === 'timetable'}
  <Timetable {...current as TimetableOptions} />
{:else if kind === 'agenda-list'}
  <AgendaList {...current as AgendaListOptions} />
{:else if kind === 'gantt-chart'}
  <GanttChart {...current as GanttChartOptions} />
{:else}
  <ResourcePlanner {...current as ResourcePlannerOptions} />
{/if}
