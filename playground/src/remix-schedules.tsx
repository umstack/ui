import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { AgendaList } from '@umstack/remix/agenda-list'
import { EventCalendar, moveScheduleEvent } from '@umstack/remix/event-calendar'
import { GanttChart, updateGanttTask } from '@umstack/remix/gantt-chart'
import { moveResourceAllocation, ResourcePlanner } from '@umstack/remix/resource-planner'
import { moveTimetableEntry, Timetable } from '@umstack/remix/timetable'
import { getContentLocale } from './i18n'
import {
  agendaLocaleLabels,
  eventCalendarLocaleLabels,
  sampleGanttData,
  samplePlannerData,
  sampleScheduleEvents,
  sampleTimetableData,
  scheduleAnchorDate,
} from './schedules-example-data'

type ScheduleKind = 'event-calendar' | 'timetable' | 'agenda-list' | 'gantt-chart' | 'resource-planner'

function RemixEventCalendarDemo(handle: Handle) {
  const locale = getContentLocale()
  let events = sampleScheduleEvents(locale)
  return () => (
    <EventCalendar
      label="Remix event calendar"
      events={events}
      defaultView="week"
      defaultDate={scheduleAnchorDate}
      today={scheduleAnchorDate}
      locale={locale === 'uk' ? 'uk-UA' : 'en-US'}
      timeZone="Europe/Kyiv"
      startHour={8}
      endHour={24}
      labels={eventCalendarLocaleLabels(locale)}
      onEventMove={move => { events = moveScheduleEvent(events, move.eventId, move); void handle.update() }}
    />
  )
}

function RemixTimetableDemo(handle: Handle) {
  const data = sampleTimetableData(getContentLocale())
  let entries = data.entries
  return () => (
    <Timetable
      label="Remix timetable"
      days={data.days}
      periods={data.periods}
      entries={entries}
      labels={data.labels}
      onEntryMove={move => { entries = moveTimetableEntry(entries, move); void handle.update() }}
    />
  )
}

function RemixAgendaListDemo(handle: Handle) {
  const locale = getContentLocale()
  let events = sampleScheduleEvents(locale)
  return () => (
    <AgendaList
      label="Remix agenda list"
      events={events}
      today={scheduleAnchorDate}
      locale={locale === 'uk' ? 'uk-UA' : 'en-US'}
      timeZone="Europe/Kyiv"
      labels={agendaLocaleLabels(locale)}
      onEventMove={move => { events = moveScheduleEvent(events, move.eventId, move); void handle.update() }}
    />
  )
}

function RemixGanttChartDemo(handle: Handle) {
  const locale = getContentLocale()
  const data = sampleGanttData(locale)
  let tasks = data.tasks
  return () => (
    <GanttChart
      label="Remix Gantt chart"
      tasks={tasks}
      today="2026-09-08"
      locale={locale === 'uk' ? 'uk-UA' : 'en-US'}
      labels={data.labels}
      onTaskChange={change => { tasks = updateGanttTask(tasks, change); void handle.update() }}
    />
  )
}

function RemixResourcePlannerDemo(handle: Handle) {
  const locale = getContentLocale()
  const data = samplePlannerData(locale)
  let allocations = data.allocations
  return () => (
    <ResourcePlanner
      label="Remix resource planner"
      resources={data.resources}
      allocations={allocations}
      defaultView="day"
      defaultDate={scheduleAnchorDate}
      today={scheduleAnchorDate}
      locale={locale === 'uk' ? 'uk-UA' : 'en-US'}
      timeZone="Europe/Kyiv"
      startHour={8}
      endHour={18}
      labels={data.labels}
      onAllocationMove={move => { allocations = moveResourceAllocation(allocations, move); void handle.update() }}
    />
  )
}

export function mountRemixSchedule(container: HTMLElement, kind: ScheduleKind): () => void {
  const root = createRoot(container)
  switch (kind) {
    case 'event-calendar': root.render(<RemixEventCalendarDemo />); break
    case 'timetable': root.render(<RemixTimetableDemo />); break
    case 'agenda-list': root.render(<RemixAgendaListDemo />); break
    case 'gantt-chart': root.render(<RemixGanttChartDemo />); break
    case 'resource-planner': root.render(<RemixResourcePlannerDemo />); break
  }
  return () => root.dispose()
}
