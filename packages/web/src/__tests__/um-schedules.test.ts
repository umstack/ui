import '../register.js'
import type {
  AgendaListOptions,
  EventCalendarMoveEvent,
  EventCalendarOptions,
  EventCalendarView,
  GanttChartOptions,
  GanttScale,
  GanttTask,
  GanttTaskChangeEvent,
  ResourceAllocation,
  ResourceAllocationMoveEvent,
  ResourcePlannerOptions,
  ResourcePlannerView,
  ScheduleEvent,
  TimetableEntry,
  TimetableMoveEvent,
  TimetableOptions,
  TimetableWeek,
} from '@umstack/core'
import { agendaListContract } from '../../../core/test-support/agenda-list-contract.js'
import { eventCalendarContract } from '../../../core/test-support/event-calendar-contract.js'
import { ganttChartContract } from '../../../core/test-support/gantt-chart-contract.js'
import { resourcePlannerContract } from '../../../core/test-support/resource-planner-contract.js'
import { timetableContract } from '../../../core/test-support/timetable-contract.js'
import type { UmAgendaList } from '../elements/um-agenda-list.js'
import type { UmEventCalendar } from '../elements/um-event-calendar.js'
import type { UmGanttChart } from '../elements/um-gantt-chart.js'
import type { UmResourcePlanner } from '../elements/um-resource-planner.js'
import type { UmTimetable } from '../elements/um-timetable.js'

const setAttr = (el: HTMLElement, name: string, value: string | number | boolean | undefined) => {
  if (value === undefined || value === false) el.removeAttribute(name)
  else if (value === true) el.setAttribute(name, '')
  else el.setAttribute(name, String(value))
}

eventCalendarContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-event-calendar') as UmEventCalendar
  let current: EventCalendarOptions = { ...initial }

  const apply = (props: EventCalendarOptions) => {
    setAttr(el, 'label', props.label)
    setAttr(el, 'default-view', props.defaultView)
    setAttr(el, 'default-date', props.defaultDate)
    setAttr(el, 'today', props.today)
    setAttr(el, 'locale', props.locale)
    setAttr(el, 'time-zone', props.timeZone)
    setAttr(el, 'first-day-of-week', props.firstDayOfWeek)
    setAttr(el, 'show-week-numbers', props.showWeekNumbers)
    setAttr(el, 'start-hour', props.startHour)
    setAttr(el, 'end-hour', props.endHour)
    setAttr(el, 'step-minutes', props.stepMinutes)
    el.readOnly = Boolean(props.readOnly)
    el.view = props.view
    el.date = props.date
    el.labels = props.labels
    el.events = props.events ?? []
  }

  el.addEventListener('um-view-change', e => current.onViewChange?.((e as CustomEvent<{ view: EventCalendarView }>).detail.view))
  el.addEventListener('um-date-change', e => current.onDateChange?.((e as CustomEvent<{ date: string }>).detail.date))
  el.addEventListener('um-select-event', e => current.onSelectEvent?.((e as CustomEvent<{ event: ScheduleEvent }>).detail.event))
  el.addEventListener('um-event-move', e => current.onEventMove?.((e as CustomEvent<EventCalendarMoveEvent>).detail))
  apply(current)
  container.append(el)

  return {
    container,
    flush: async () => { await Promise.resolve() },
    update: async next => { current = { ...current, ...next }; apply(current) },
    destroy: () => { el.remove() },
  }
})

timetableContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-timetable') as UmTimetable
  let current: TimetableOptions = { ...initial }

  const apply = (props: TimetableOptions) => {
    setAttr(el, 'label', props.label)
    setAttr(el, 'default-room', props.defaultRoom)
    setAttr(el, 'layout', props.layout)
    setAttr(el, 'today', props.today)
    setAttr(el, 'heading-level', props.headingLevel)
    setAttr(el, 'default-week', props.defaultWeek)
    el.hideRoomFilter = Boolean(props.hideRoomFilter)
    el.hideWeekFilter = Boolean(props.hideWeekFilter)
    el.readOnly = Boolean(props.readOnly)
    el.room = props.room
    el.week = props.week
    el.labels = props.labels
    el.days = props.days ?? []
    el.periods = props.periods ?? []
    el.entries = props.entries ?? []
  }

  el.addEventListener('um-room-change', e => current.onRoomChange?.((e as CustomEvent<{ room: string }>).detail.room))
  el.addEventListener('um-week-change', e => current.onWeekChange?.((e as CustomEvent<{ week: TimetableWeek | '' }>).detail.week))
  el.addEventListener('um-select-entry', e => current.onSelectEntry?.((e as CustomEvent<{ entry: TimetableEntry }>).detail.entry))
  el.addEventListener('um-entry-move', e => current.onEntryMove?.((e as CustomEvent<TimetableMoveEvent>).detail))
  apply(current)
  container.append(el)

  return {
    container,
    flush: async () => { await Promise.resolve() },
    update: async next => { current = { ...current, ...next }; apply(current) },
    destroy: () => { el.remove() },
  }
})

agendaListContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-agenda-list') as UmAgendaList
  let current: AgendaListOptions = { ...initial }

  const apply = (props: AgendaListOptions) => {
    setAttr(el, 'label', props.label)
    setAttr(el, 'start-date', props.startDate)
    setAttr(el, 'end-date', props.endDate)
    setAttr(el, 'today', props.today)
    setAttr(el, 'locale', props.locale)
    setAttr(el, 'time-zone', props.timeZone)
    setAttr(el, 'heading-level', props.headingLevel)
    el.showEmptyDays = Boolean(props.showEmptyDays)
    el.readOnly = Boolean(props.readOnly)
    el.labels = props.labels
    el.onEventMove = props.onEventMove
    el.events = props.events ?? []
  }

  el.addEventListener('um-select-event', e => current.onSelectEvent?.((e as CustomEvent<{ event: ScheduleEvent }>).detail.event))
  apply(current)
  container.append(el)

  return {
    container,
    flush: async () => { await Promise.resolve() },
    update: async next => { current = { ...current, ...next }; apply(current) },
    destroy: () => { el.remove() },
  }
})

ganttChartContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-gantt-chart') as UmGanttChart
  let current: GanttChartOptions = { ...initial }

  const apply = (props: GanttChartOptions) => {
    setAttr(el, 'label', props.label)
    setAttr(el, 'default-scale', props.defaultScale)
    setAttr(el, 'today', props.today)
    setAttr(el, 'locale', props.locale)
    setAttr(el, 'first-day-of-week', props.firstDayOfWeek)
    el.readOnly = Boolean(props.readOnly)
    el.scale = props.scale
    el.labels = props.labels
    el.links = props.links ?? []
    el.tasks = props.tasks ?? []
  }

  el.addEventListener('um-scale-change', e => current.onScaleChange?.((e as CustomEvent<{ scale: GanttScale }>).detail.scale))
  el.addEventListener('um-select-task', e => current.onSelectTask?.((e as CustomEvent<{ task: GanttTask }>).detail.task))
  el.addEventListener('um-task-change', e => current.onTaskChange?.((e as CustomEvent<GanttTaskChangeEvent>).detail))
  apply(current)
  container.append(el)

  return {
    container,
    flush: async () => { await Promise.resolve() },
    update: async next => { current = { ...current, ...next }; apply(current) },
    destroy: () => { el.remove() },
  }
})

resourcePlannerContract('Web', async initial => {
  const container = document.createElement('div')
  document.body.append(container)
  const el = document.createElement('um-resource-planner') as UmResourcePlanner
  let current: ResourcePlannerOptions = { ...initial }

  const apply = (props: ResourcePlannerOptions) => {
    setAttr(el, 'label', props.label)
    setAttr(el, 'default-view', props.defaultView)
    setAttr(el, 'default-date', props.defaultDate)
    setAttr(el, 'default-group', props.defaultGroup)
    setAttr(el, 'today', props.today)
    setAttr(el, 'locale', props.locale)
    setAttr(el, 'time-zone', props.timeZone)
    setAttr(el, 'first-day-of-week', props.firstDayOfWeek)
    setAttr(el, 'start-hour', props.startHour)
    setAttr(el, 'end-hour', props.endHour)
    setAttr(el, 'step-minutes', props.stepMinutes)
    el.readOnly = Boolean(props.readOnly)
    el.view = props.view
    el.date = props.date
    el.group = props.group
    el.labels = props.labels
    el.resources = props.resources ?? []
    el.allocations = props.allocations ?? []
  }

  el.addEventListener('um-view-change', e => current.onViewChange?.((e as CustomEvent<{ view: ResourcePlannerView }>).detail.view))
  el.addEventListener('um-date-change', e => current.onDateChange?.((e as CustomEvent<{ date: string }>).detail.date))
  el.addEventListener('um-group-change', e => current.onGroupChange?.((e as CustomEvent<{ group: string }>).detail.group))
  el.addEventListener('um-select-allocation', e => current.onSelectAllocation?.((e as CustomEvent<{ allocation: ResourceAllocation }>).detail.allocation))
  el.addEventListener('um-allocation-move', e => current.onAllocationMove?.((e as CustomEvent<ResourceAllocationMoveEvent>).detail))
  apply(current)
  container.append(el)

  return {
    container,
    flush: async () => { await Promise.resolve() },
    update: async next => { current = { ...current, ...next }; apply(current) },
    destroy: () => { el.remove() },
  }
})
