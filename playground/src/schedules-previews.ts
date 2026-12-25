import {
  moveResourceAllocation,
  moveScheduleEvent,
  moveTimetableEntry,
  updateGanttTask,
  type EventCalendarMoveEvent,
  type GanttTaskChangeEvent,
  type ResourceAllocationMoveEvent,
  type TimetableMoveEvent,
  type UmAgendaList,
  type UmEventCalendar,
  type UmGanttChart,
  type UmResourcePlanner,
  type UmTimetable,
} from '@umstack/web'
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
import { section, showcase } from './showcase'

const full = 'display:block;inline-size:100%;min-inline-size:0'
const text = (en: string, uk: string) => (getContentLocale() === 'uk' ? uk : en)

function mountRemixAsync(
  target: HTMLElement,
  kind: 'event-calendar' | 'timetable' | 'agenda-list' | 'gantt-chart' | 'resource-planner',
): () => void {
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-schedules').then(({ mountRemixSchedule }) => {
    if (!disposed) dispose = mountRemixSchedule(target, kind)
  })
  return () => {
    disposed = true
    dispose?.()
  }
}

export function eventCalendarPreview(c: HTMLElement) {
  const locale = getContentLocale()
  const lang = locale === 'uk' ? 'uk-UA' : 'en-US'
  c.innerHTML = showcase(
    section(
      text('Interactive month, week & day calendar', 'Інтерактивний календар: місяць, тиждень і день'),
      `<um-event-calendar id="ec-main" label="${text('Faculty event calendar', 'Календар подій факультету')}" default-view="week" default-date="${scheduleAnchorDate}" today="${scheduleAnchorDate}" locale="${lang}" time-zone="Europe/Kyiv" first-day-of-week="mon" show-week-numbers start-hour="8" end-hour="24" style="${full}"></um-event-calendar>
       <output id="ec-status" aria-live="polite">${text('Drag an event, use its keyboard handle (↕), or open its menu (⋯).', 'Перетягніть подію, натисніть ↕ і скористайтеся стрілками або відкрийте меню (⋯).')}</output>`,
    ),
    section(
      text('Read-only & right-to-left', 'Лише для читання та справа наліво'),
      `<div dir="rtl" style="inline-size:100%"><um-event-calendar id="ec-rtl" read-only label="${text('Right-to-left calendar', 'Календар справа наліво')}" default-view="month" default-date="${scheduleAnchorDate}" today="${scheduleAnchorDate}" locale="${lang}" first-day-of-week="sat" style="${full}"></um-event-calendar></div>`,
    ),
    section('Remix', '<div id="remix-event-calendar" style="inline-size:100%"></div>'),
  )

  const main = c.querySelector<UmEventCalendar>('#ec-main')!
  const rtl = c.querySelector<UmEventCalendar>('#ec-rtl')!
  const status = c.querySelector<HTMLOutputElement>('#ec-status')!
  const initialEvents = sampleScheduleEvents(locale)
  main.labels = eventCalendarLocaleLabels(locale)
  main.events = initialEvents
  rtl.labels = eventCalendarLocaleLabels(locale)
  rtl.events = initialEvents

  main.addEventListener('um-event-move', event => {
    const move = (event as CustomEvent<EventCalendarMoveEvent>).detail
    main.events = moveScheduleEvent(main.events, move.eventId, move)
    status.textContent = `um-event-move: ${move.eventId} → ${move.start}`
  })

  return mountRemixAsync(c.querySelector('#remix-event-calendar')!, 'event-calendar')
}

export function timetablePreview(c: HTMLElement) {
  const locale = getContentLocale()
  const data = sampleTimetableData(locale)
  c.innerHTML = showcase(
    section(
      text('Lessons by day, period, room & week (with conflict detection)', 'Розклад за днями, парами, аудиторіями й тижнями (з виявленням накладок)'),
      `<um-timetable id="tt-main" label="${text('Group CS-21 timetable', 'Розклад групи КН-21')}" style="${full}"></um-timetable>
       <output id="tt-status" aria-live="polite">${text('Filter by room, drag a lesson, or move via keyboard / menu.', 'Виберіть аудиторію або тиждень, перетягніть пару чи перенесіть її з клавіатури або через меню.')}</output>`,
    ),
    section(
      text('List by day, read-only', 'Список за днями, лише для читання'),
      `<um-timetable id="tt-ro" read-only hide-room-filter layout="list" today="wed" label="${text('Read-only timetable', 'Розклад лише для читання')}" style="${full}"></um-timetable>`,
    ),
    section('Remix', '<div id="remix-timetable" style="inline-size:100%"></div>'),
  )

  const main = c.querySelector<UmTimetable>('#tt-main')!
  const ro = c.querySelector<UmTimetable>('#tt-ro')!
  const status = c.querySelector<HTMLOutputElement>('#tt-status')!
  for (const el of [main, ro]) {
    el.labels = data.labels
    el.days = data.days
    el.periods = data.periods
    el.entries = data.entries
  }

  main.addEventListener('um-entry-move', event => {
    const move = (event as CustomEvent<TimetableMoveEvent>).detail
    main.entries = moveTimetableEntry(main.entries, move)
    status.textContent = `um-entry-move: ${move.entryId} → ${move.toDay} / ${move.toPeriod}`
  })

  return mountRemixAsync(c.querySelector('#remix-timetable')!, 'timetable')
}

export function agendaListPreview(c: HTMLElement) {
  const locale = getContentLocale()
  const lang = locale === 'uk' ? 'uk-UA' : 'en-US'
  c.innerHTML = showcase(
    section(
      text('Agenda grouped by day (all-day first + overnight continuation)', 'Список подій за днями (спершу події на весь день; нічні події видно в обох днях)'),
      `<um-agenda-list id="ag-main" allow-move label="${text('Upcoming faculty agenda', 'Найближчі події факультету')}" today="${scheduleAnchorDate}" locale="${lang}" time-zone="Europe/Kyiv" style="${full}"></um-agenda-list>
       <output id="ag-status" aria-live="polite">${text('Use ArrowUp / ArrowDown between items or shift an event by one day.', 'Переходьте між подіями стрілками вгору й вниз або перенесіть подію на сусідній день.')}</output>`,
    ),
    section(
      text('Empty state', 'Порожній стан'),
      `<um-agenda-list id="ag-empty" label="${text('Empty agenda', 'Порожній розклад')}" style="${full}"></um-agenda-list>`,
    ),
    section('Remix', '<div id="remix-agenda-list" style="inline-size:100%"></div>'),
  )

  const main = c.querySelector<UmAgendaList>('#ag-main')!
  const empty = c.querySelector<UmAgendaList>('#ag-empty')!
  const status = c.querySelector<HTMLOutputElement>('#ag-status')!
  main.labels = agendaLocaleLabels(locale)
  main.events = sampleScheduleEvents(locale)
  empty.labels = agendaLocaleLabels(locale)
  empty.events = []

  main.addEventListener('um-event-move', event => {
    const move = (event as CustomEvent<EventCalendarMoveEvent>).detail
    main.events = moveScheduleEvent(main.events, move.eventId, move)
    status.textContent = `um-event-move: ${move.eventId} → ${move.start}`
  })

  return mountRemixAsync(c.querySelector('#remix-agenda-list')!, 'agenda-list')
}

export function ganttChartPreview(c: HTMLElement) {
  const locale = getContentLocale()
  const lang = locale === 'uk' ? 'uk-UA' : 'en-US'
  const data = sampleGanttData(locale)
  c.innerHTML = showcase(
    section(
      text('Course launch plan with dates, milestones & dependency links', 'План запуску курсу з датами, віхами та залежностями'),
      `<um-gantt-chart id="gc-main" label="${text('Course launch Gantt chart', 'Діаграма Ганта запуску курсу')}" today="2026-09-08" locale="${lang}" style="${full}"></um-gantt-chart>
       <output id="gc-status" aria-live="polite">${text('Drag a bar or edge, lift with ↔ and use Arrow / Shift+Arrow, or open the menu.', 'Перетягніть смужку або її край, натисніть ↔ і скористайтеся стрілками або відкрийте меню.')}</output>`,
    ),
    section(
      text('Read-only (week scale)', 'Лише для читання (тижневий масштаб)'),
      `<um-gantt-chart id="gc-ro" read-only default-scale="week" label="${text('Read-only Gantt chart', 'Діаграма Ганта лише для читання')}" today="2026-09-08" locale="${lang}" style="${full}"></um-gantt-chart>`,
    ),
    section('Remix', '<div id="remix-gantt-chart" style="inline-size:100%"></div>'),
  )

  const main = c.querySelector<UmGanttChart>('#gc-main')!
  const ro = c.querySelector<UmGanttChart>('#gc-ro')!
  const status = c.querySelector<HTMLOutputElement>('#gc-status')!
  for (const el of [main, ro]) {
    el.labels = data.labels
    el.tasks = data.tasks
  }

  main.addEventListener('um-task-change', event => {
    const change = (event as CustomEvent<GanttTaskChangeEvent>).detail
    main.tasks = updateGanttTask(main.tasks, change)
    status.textContent = `um-task-change: ${change.taskId} → ${change.start}..${change.end}`
  })

  return mountRemixAsync(c.querySelector('#remix-gantt-chart')!, 'gantt-chart')
}

export function resourcePlannerPreview(c: HTMLElement) {
  const locale = getContentLocale()
  const lang = locale === 'uk' ? 'uk-UA' : 'en-US'
  const data = samplePlannerData(locale)
  c.innerHTML = showcase(
    section(
      text('Room and faculty planner (with double-booking detection)', 'Планувальник аудиторій і викладачів (із виявленням накладок)'),
      `<um-resource-planner id="rp-main" label="${text('Room and faculty planner', 'Планувальник аудиторій і викладачів')}" default-view="day" default-date="${scheduleAnchorDate}" today="${scheduleAnchorDate}" locale="${lang}" time-zone="Europe/Kyiv" start-hour="8" end-hour="18" style="${full}"></um-resource-planner>
       <output id="rp-status" aria-live="polite">${text('Drag a booking to another row or time, press ✥ and use Arrow keys, or reassign from the menu.', 'Перетягніть бронювання в інший рядок або на інший час, натисніть ✥ і скористайтеся стрілками або відкрийте меню.')}</output>`,
    ),
    section(
      text('Week view (read-only)', 'Тижневий вигляд (лише для читання)'),
      `<um-resource-planner id="rp-week" read-only default-view="week" default-date="${scheduleAnchorDate}" today="${scheduleAnchorDate}" locale="${lang}" time-zone="Europe/Kyiv" style="${full}"></um-resource-planner>`,
    ),
    section('Remix', '<div id="remix-resource-planner" style="inline-size:100%"></div>'),
  )

  const main = c.querySelector<UmResourcePlanner>('#rp-main')!
  const week = c.querySelector<UmResourcePlanner>('#rp-week')!
  const status = c.querySelector<HTMLOutputElement>('#rp-status')!
  for (const el of [main, week]) {
    el.labels = data.labels
    el.resources = data.resources
    el.allocations = data.allocations
  }

  main.addEventListener('um-allocation-move', event => {
    const move = (event as CustomEvent<ResourceAllocationMoveEvent>).detail
    main.allocations = moveResourceAllocation(main.allocations, move)
    status.textContent = `um-allocation-move: ${move.allocationId} → ${move.toResourceId} (${move.start})`
  })

  return mountRemixAsync(c.querySelector('#remix-resource-planner')!, 'resource-planner')
}
