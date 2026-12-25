import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { DateFormatter } from '@internationalized/date'
import type { DayOfWeek } from '@internationalized/date'
import { dateLocale } from './date.js'
import {
  buildMonthGrid,
  buildWeekDays,
  createTimeAxis,
  describeScheduleTimes,
  diffDaysIso,
  formatDayHeading,
  isoWeekNumber,
  layoutNormalizedAllDay,
  layoutNormalizedDay,
  moveScheduleEvent,
  normalizeScheduleEvents,
  parseCalendarDateSafe,
  resizeScheduleEvent,
  shiftScheduleEvent,
  todayIsoDate,
} from './event-layout.js'
import type { DayTimeSegment, NormalizedScheduleEvent, ScheduleEvent, ScheduleTimes, TimeAxis } from './event-layout.js'
import { elementAt, ScheduleController } from './schedule-controller.js'
import type { ScheduleMenuAction, ScheduleMoveAnswer } from './schedule-controller.js'
import { h } from './view-node.js'
import type { ViewNode } from './view-node.js'

export type EventCalendarView = 'month' | 'week' | 'day'

export interface EventCalendarMoveEvent extends ScheduleMoveAnswer {
  eventId: string
  start: string
  end?: string
  allDay: boolean
}

export interface EventCalendarLabels {
  previous: string
  next: string
  today: string
  viewGroup: string
  month: string
  week: string
  day: string
  allDay: string
  noEvents: string
  moreEvents: (count: number) => string
  moveHandle: (title: string) => string
  moveMenu: (title: string) => string
  moveEarlier: string
  moveLater: string
  movePreviousDay: string
  moveNextDay: string
  extendDuration: string
  shortenDuration: string
  continuesBefore: string
  continuesAfter: string
  lifted: (title: string, target: string) => string
  /** Shown on an event while it is being moved. */
  target: (target: string) => string
  /** The owner has not answered yet. */
  moving: (title: string, target: string) => string
  movedTo: (title: string, target: string) => string
  /** The owner refused the move. */
  returned: (title: string, target: string) => string
  cancelled: (title: string) => string
  keyboardInstructions: string
  openDay: (dateLabel: string) => string
  weekNumber: (week: number) => string
  /** The second of two equal hours on the day the clocks go back. */
  repeatedHour: (time: string) => string
}

export interface EventCalendarOptions {
  events?: readonly ScheduleEvent[]
  /** Controlled active view (`'month' | 'week' | 'day'`). */
  view?: EventCalendarView
  /** Uncontrolled initial view. Defaults to `'week'`. */
  defaultView?: EventCalendarView
  onViewChange?: (view: EventCalendarView) => void
  /** Controlled anchor ISO date (`YYYY-MM-DD`). */
  date?: string
  /** Uncontrolled initial anchor ISO date. */
  defaultDate?: string
  onDateChange?: (date: string) => void
  /** Reference "today" ISO date (`YYYY-MM-DD`). Defaults to current local date in `timeZone`. */
  today?: string
  locale?: string
  timeZone?: string
  firstDayOfWeek?: DayOfWeek
  /** Shows ISO 8601 week numbers in the month and week views. */
  showWeekNumbers?: boolean
  /** First visible hour in week/day view. Earlier hours appear when an event needs them. Defaults to 0. */
  startHour?: number
  /** Hour after the last visible one. Later hours appear when an event needs them. Defaults to 24. */
  endHour?: number
  /** Minutes per move step in week/day view. Defaults to 30. */
  stepMinutes?: number
  /** Accessible name for the calendar region. */
  label?: string
  /** Hides move handles and rescheduling menus. */
  readOnly?: boolean
  onSelectEvent?: (event: ScheduleEvent) => void
  /** Update `events` to accept the move, or leave them as they are to refuse it. Return a promise to answer later. */
  onEventMove?: (move: EventCalendarMoveEvent) => unknown
  labels?: Partial<EventCalendarLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

const eventCalendarLabels = /* @__PURE__ */ labelTable<EventCalendarLabels>(({ t }) => ({
  previous: t('eventCalendar.previous', 'Previous period'),
  next: t('eventCalendar.next', 'Next period'),
  today: t('eventCalendar.today', 'Today'),
  viewGroup: t('eventCalendar.viewGroup', 'Calendar view'),
  month: t('eventCalendar.month', 'Month'),
  week: t('eventCalendar.week', 'Week'),
  day: t('eventCalendar.day', 'Day'),
  allDay: t('eventCalendar.allDay', 'All day'),
  noEvents: t('eventCalendar.noEvents', 'No events scheduled.'),
  moreEvents: count => t('eventCalendar.moreEvents', '+{count} more', { count }),
  moveHandle: title => t('eventCalendar.moveHandle', 'Move {title}', { title }),
  moveMenu: title => t('eventCalendar.moveMenu', 'Reschedule {title}', { title }),
  moveEarlier: t('eventCalendar.moveEarlier', 'Move earlier'),
  moveLater: t('eventCalendar.moveLater', 'Move later'),
  movePreviousDay: t('eventCalendar.movePreviousDay', 'Move to previous day'),
  moveNextDay: t('eventCalendar.moveNextDay', 'Move to next day'),
  extendDuration: t('eventCalendar.extendDuration', 'Extend duration'),
  shortenDuration: t('eventCalendar.shortenDuration', 'Shorten duration'),
  continuesBefore: t('eventCalendar.continuesBefore', 'Continues from previous day'),
  continuesAfter: t('eventCalendar.continuesAfter', 'Continues into next day'),
  lifted: (title, target) => t('eventCalendar.lifted', 'Picked up {title}. Target: {target}. Use arrow keys, Enter to drop, Escape to cancel.', { title, target }),
  target: target => t('eventCalendar.target', 'New time: {target}', { target }),
  moving: (title, target) => t('eventCalendar.moving', 'Moving {title} to {target}…', { title, target }),
  movedTo: (title, target) => t('eventCalendar.movedTo', '{title} moved to {target}.', { title, target }),
  returned: (title, target) => t('eventCalendar.returned', '{title} was not moved. It is back at {target}.', { title, target }),
  cancelled: title => t('eventCalendar.cancelled', 'Move cancelled for {title}.', { title }),
  keyboardInstructions: t('eventCalendar.keyboardInstructions', 'Press Space or Enter to pick up, arrow keys to reschedule, Space or Enter to drop, Escape to cancel.'),
  openDay: date => t('eventCalendar.openDay', 'Open day {date}', { date }),
  weekNumber: week => t('eventCalendar.weekNumber', 'Week {week}', { week }),
  repeatedHour: time => t('eventCalendar.repeatedHour', '{time} (again)', { time }),
}))

type CalendarMove = Omit<EventCalendarMoveEvent, 'waitUntil'>
interface PointerOrigin { day: string; minutes: number | undefined }

/** Events a day of the month shows before "more". */
const monthEvents = 3
/** An event is drawn at least this tall, which is 1.75rem of a 3rem hour. */
const shortestEvent = 35
const stopKey = (id: string, day: string) => `${id}@${day}`

export class EventCalendarController extends ScheduleController<EventCalendarOptions, ScheduleTimes, CalendarMove> {
  /** The content for server HTML. */
  static html(options: EventCalendarOptions): string { return new EventCalendarController(undefined, () => options).html() }

  private internalView: EventCalendarView
  private internalDate: string
  private normalized: NormalizedScheduleEvent[] = []
  private byId = new Map<string, NormalizedScheduleEvent>()
  private axis: TimeAxis | undefined

  constructor(root: HTMLElement | undefined, readOptions: () => EventCalendarOptions) {
    super(root, readOptions, 'event-calendar')
    const { options } = this
    this.internalView = options.view ?? options.defaultView ?? 'week'
    this.internalDate = options.date ?? options.defaultDate ?? options.today ?? todayIsoDate(options.timeZone)
  }

  protected prepare(): void {
    const { options } = this
    if (options.view !== undefined) this.internalView = options.view
    if (parseCalendarDateSafe(options.date)) this.internalDate = options.date!
    const events = this.withPending(options.events ?? [], (events, move) => moveScheduleEvent(events, move.eventId, move))
    this.normalized = normalizeScheduleEvents(events, { timeZone: options.timeZone })
      .sort((a, b) => a.startEpochMs - b.startEpochMs || b.endEpochMs - a.endEpochMs || a.id.localeCompare(b.id))
    this.byId = new Map(this.normalized.map(item => [item.id, item]))
  }

  private get labels(): EventCalendarLabels { return eventCalendarLabels(this.options.labels, this.options.i18n) }
  private get today() { return this.options.today ?? todayIsoDate(this.options.timeZone) }
  private get stepMinutes() { return Math.max(5, this.options.stepMinutes ?? 30) }
  private event(id: string) { return this.byId.get(id)?.event }
  private item(id: string) { return this.byId.get(id) }

  private setView(view: EventCalendarView, date?: string): void {
    const { options } = this
    const nextDate = date !== undefined && date !== this.internalDate ? date : undefined
    const nextView = view !== this.internalView ? view : undefined
    if (nextDate !== undefined && options.date === undefined) this.internalDate = nextDate
    if (nextView !== undefined && options.view === undefined) this.internalView = nextView
    if (nextDate !== undefined) options.onDateChange?.(nextDate)
    if (nextView !== undefined) options.onViewChange?.(nextView)
    this.render()
  }

  private stepPeriod(direction: -1 | 1): void {
    const current = parseCalendarDateSafe(this.internalDate)
    if (!current) return
    const { internalView: view } = this
    this.setView(view, current.add(view === 'month' ? { months: direction } : { days: view === 'week' ? direction * 7 : direction }).toString())
  }

  protected itemTitle(id: string) { return this.event(id)?.title }
  protected isLocked(id: string) { return Boolean(this.event(id)?.locked) }
  protected placeKey(id: string) {
    const event = this.options.events?.find(event => event.id === id)
    const item = event && normalizeScheduleEvents([event], { timeZone: this.options.timeZone })[0]
    return item && [item.allDay, item.startEpochMs, item.endEpochMs].join()
  }

  protected describe(id: string, target?: ScheduleTimes): string {
    const event = target ? this.event(id) : this.options.events?.find(event => event.id === id)
    if (!event) return ''
    const { i18n, locale = i18n?.locale, timeZone } = this.options
    return describeScheduleTimes({ start: event.start, end: event.end, ...target, allDay: this.item(id)?.allDay }, { locale, timeZone })
  }

  protected messages() {
    const { lifted, moving, movedTo, returned, cancelled, moveMenu: menu } = this.labels
    return { lifted, moving, movedTo, returned, cancelled, menu }
  }

  protected initialTarget(id: string): ScheduleTimes | undefined {
    const event = this.event(id)
    return event && { start: event.start, end: event.end }
  }

  /** Every step starts from the previous one, so a step over a clock change is not repeated or lost. */
  protected step(id: string, target: ScheduleTimes, { inline, block, resize }: { inline: number; block: number; resize: boolean }) {
    const event = this.event(id)
    if (!event) return undefined
    const { timeZone } = this.options
    const moved = { ...event, ...target }
    const month = this.internalView === 'month'
    const allDay = Boolean(this.item(id)?.allDay)
    if (resize) {
      const forward = inline || block
      return resizeScheduleEvent(moved, allDay || month ? { days: forward } : { minutes: forward * this.stepMinutes, minimum: this.stepMinutes }, timeZone)
    }
    if (inline || month) return shiftScheduleEvent(moved, { days: inline + block * 7 }, timeZone)
    return allDay ? undefined : shiftScheduleEvent(moved, { minutes: block * this.stepMinutes }, timeZone)
  }

  protected createMove(id: string, target: ScheduleTimes): CalendarMove | undefined {
    const event = this.event(id)
    if (!event || (event.start === target.start && event.end === target.end)) return undefined
    return { eventId: id, start: target.start, end: target.end, allDay: Boolean(this.item(id)?.allDay) }
  }

  protected notify(move: CalendarMove) { return this.options.onEventMove?.(move as EventCalendarMoveEvent) }

  protected override menuActions(id: string): ScheduleMenuAction[] {
    const { labels } = this
    return [
      ...this.item(id)?.allDay ? [] : [{ key: 'earlier', label: labels.moveEarlier }, { key: 'later', label: labels.moveLater }],
      { key: 'prev-day', label: labels.movePreviousDay },
      { key: 'next-day', label: labels.moveNextDay },
      { key: 'extend', label: labels.extendDuration },
      { key: 'shorten', label: labels.shortenDuration },
    ]
  }

  protected override chooseAction(id: string, action: string): ScheduleTimes | undefined {
    const event = this.event(id)
    if (!event) return undefined
    const { options: { timeZone }, stepMinutes } = this
    if (action === 'earlier' || action === 'later') return shiftScheduleEvent(event, { minutes: action === 'later' ? stepMinutes : -stepMinutes }, timeZone)
    if (action === 'prev-day' || action === 'next-day') return shiftScheduleEvent(event, { days: action === 'next-day' ? 1 : -1 }, timeZone)
    const sign = action === 'extend' ? 1 : -1
    return resizeScheduleEvent(event, this.item(id)?.allDay ? { days: sign } : { minutes: sign * stepMinutes, minimum: stepMinutes }, timeZone)
  }

  /** The day and clock time under the pointer. */
  private placeAt(x: number, y: number, timed: boolean): PointerOrigin | undefined {
    if (this.internalView === 'month') {
      const day = elementAt(this.root!.querySelectorAll<HTMLElement>('.event-calendar-day-cell'), x, y)?.dataset.dropDay
      return day === undefined ? undefined : { day, minutes: undefined }
    }
    const columns = [...this.root!.querySelectorAll<HTMLElement>('.event-calendar-day-column')]
    const column = columns.find(node => {
      const { left, right } = node.getBoundingClientRect()
      return x >= left && x < right
    })
    if (!column) return undefined
    const day = column.dataset.dropDay!
    if (!timed || !this.axis) return { day, minutes: undefined }
    const { top, height } = column.getBoundingClientRect()
    return { day, minutes: this.axis.clockMinutes((y - top) / Math.max(1, height) * this.axis.rows.length) }
  }

  protected override pointerOrigin(id: string, _key: string, event: PointerEvent) {
    return this.placeAt(event.clientX, event.clientY, !this.item(id)?.allDay)
  }

  protected override pointerTarget(id: string, origin: unknown, x: number, y: number): ScheduleTimes | undefined {
    const event = this.event(id)
    const from = origin as PointerOrigin | undefined
    const to = this.placeAt(x, y, !this.item(id)?.allDay)
    if (!event || !from || !to) return undefined
    const minutes = Math.round(((to.minutes ?? 0) - (from.minutes ?? 0)) / this.stepMinutes) * this.stepMinutes
    return shiftScheduleEvent(event, { days: diffDaysIso(from.day, to.day), minutes, clock: true }, this.options.timeZone)
  }

  protected clicked(target: Element): void {
    const nav = target.closest<HTMLElement>('[data-nav]')?.dataset.nav
    if (nav === 'today') this.setView(this.internalView, this.today)
    else if (nav) this.stepPeriod(nav === 'next' ? 1 : -1)
    const view = target.closest<HTMLElement>('[data-view-mode]')?.dataset.viewMode
    if (view) this.setView(view as EventCalendarView)
    const day = target.closest<HTMLElement>('[data-open-day]')?.dataset.openDay
    if (day) this.setView('day', day)
    const id = target.closest('.event-calendar-event-btn')?.closest<HTMLElement>('[data-event-id]')?.dataset.eventId
    const event = id === undefined ? undefined : this.event(id)
    if (event) this.options.onSelectEvent?.(event)
  }

  protected rootData() { return { 'data-view': this.internalView } }

  protected view(): ViewNode[] {
    const { labels, internalView: view, internalDate: anchor, options } = this
    const locale = dateLocale(options.locale ?? options.i18n?.locale)
    const content = view === 'month' ? this.monthView(locale) : this.timeView(locale)
    const nav = (action: string, text: string, label?: string) =>
      h('button', { class: `event-calendar-nav-btn${label ? '' : ' event-calendar-today-btn'}`, type: 'button', 'data-nav': action, 'aria-label': label }, text)
    return [
      h('div', { key: 'toolbar', class: 'event-calendar-toolbar' },
        h('div', { class: 'event-calendar-nav' }, nav('prev', '‹', labels.previous), nav('today', labels.today), nav('next', '›', labels.next)),
        h('h2', { class: 'event-calendar-title', 'aria-live': 'polite' }, this.title(view, anchor, locale)),
        h('div', { class: 'event-calendar-views', role: 'group', 'aria-label': labels.viewGroup },
          (['month', 'week', 'day'] as const).map(mode => h('button', {
            class: 'event-calendar-view-btn', type: 'button', 'data-view-mode': mode, 'aria-pressed': String(view === mode),
          }, labels[mode])))),
      content,
    ]
  }

  private title(view: EventCalendarView, anchorIso: string, locale: string): string {
    const anchor = parseCalendarDateSafe(anchorIso)
    if (!anchor) return anchorIso
    const format = (options: Intl.DateTimeFormatOptions) => new DateFormatter(locale, { ...options, timeZone: 'UTC' })
    if (view === 'month') return format({ month: 'long', year: 'numeric' }).format(anchor.toDate('UTC'))
    if (view === 'day') return format({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(anchor.toDate('UTC'))
    const week = buildWeekDays(anchorIso, { locale, firstDayOfWeek: this.options.firstDayOfWeek })
    const at = (day: string) => parseCalendarDateSafe(day)!.toDate('UTC')
    const range = format({ month: 'short', day: 'numeric', year: 'numeric' }).formatRange(at(week[0]!), at(week[6]!))
    return this.options.showWeekNumbers ? `${range} · ${this.labels.weekNumber(isoWeekNumber(week[0]!))}` : range
  }

  /** An event on one day, with everything a screen reader needs in the name of its first button. */
  private eventNode(
    { event, allDay }: Pick<NormalizedScheduleEvent, 'event' | 'allDay'>,
    day: string,
    attrs: { class: string; style?: string; [name: string]: string | undefined },
    time: string,
    notes: string[],
  ): ViewNode {
    const { labels, options } = this
    const key = stopKey(event.id, day)
    const lifted = this.drag?.id === event.id ? this.drag : undefined
    const target = lifted?.target && labels.target(this.describe(event.id, lifted.target))
    const open = h('button', {
      class: 'event-calendar-event-btn', type: 'button', 'data-schedule-part': 'open',
      'aria-label': [event.title, formatDayHeading(day, dateLocale(options.locale ?? options.i18n?.locale), { weekday: 'long', month: 'long' }), time, event.location, ...notes].filter(Boolean).join(', '),
    },
      h('span', { class: 'event-calendar-event-title' }, event.title),
      h('span', { class: 'event-calendar-event-time' }, [time, event.location].filter(Boolean).join(' · ')),
      notes.length > 0 && h('span', { class: 'event-calendar-event-note' }, notes.join(' · ')),
      target && h('span', { class: 'event-calendar-event-target' }, target))
    const buttons = options.readOnly ? [] : this.controls(event.id, '↕', {
      handle: labels.moveHandle(event.title), menu: labels.moveMenu(event.title), instructions: labels.keyboardInstructions,
    }, { handle: 'data-calendar-handle', menu: 'data-calendar-menu-trigger', className: 'event-calendar-control', prefix: 'event-calendar' })
    this.stop(key, event.id, [open, ...buttons])
    return h('div', {
      key, role: 'listitem', ...attrs, class: `event-calendar-event ${attrs.class}`,
      'data-event-id': event.id, 'data-schedule-stop': key, 'data-color': event.color ?? (allDay ? 'secondary' : 'primary'),
      'data-all-day': allDay ? 'true' : undefined, 'data-lifted': lifted ? 'true' : undefined, 'data-pending': this.isPending(event.id) ? 'true' : undefined,
    }, open, buttons.length > 0 && h('div', { class: 'event-calendar-event-controls' }, buttons))
  }

  private dayButton(day: string, attrs: Record<string, string>, ...children: (ViewNode | string | false)[]): ViewNode {
    const key = `day:${day}`
    const button = h('button', {
      ...attrs, type: 'button', 'data-open-day': day, 'data-schedule-stop': key, 'data-schedule-part': 'open',
      'aria-current': day === this.today ? 'date' : undefined,
    }, ...children)
    this.stop(key, undefined, [button])
    return button
  }

  /** The dragged event at its new time, as one normalized event. */
  private preview(): NormalizedScheduleEvent | undefined {
    const target = this.drag?.target
    const event = target && this.event(this.drag!.id)
    if (!event || (event.start === target.start && event.end === target.end)) return undefined
    return normalizeScheduleEvents([{ ...event, ...target }], { timeZone: this.options.timeZone })[0]
  }

  private times(segment: Pick<DayTimeSegment, 'startLabel' | 'endLabel' | 'startMinute' | 'endMinute'>): string {
    return segment.startMinute === segment.endMinute ? segment.startLabel : `${segment.startLabel}–${segment.endLabel}`
  }

  private monthView(locale: string): ViewNode {
    const { labels, options, today, internalDate: anchor } = this
    const { timeZone, showWeekNumbers } = options
    const weeks = buildMonthGrid(anchor, { locale, firstDayOfWeek: options.firstDayOfWeek, today })
    const heading = (day: string, weekday: 'short' | 'long') => formatDayHeading(day, locale, { weekday, month: undefined, day: undefined })
    const first = weeks[0]![0]!.date
    const last = weeks.at(-1)![6]!.date
    const byDay = new Map<string, NormalizedScheduleEvent[]>()
    for (const item of this.normalized) {
      if (item.lastDate < first || item.startDate > last) continue
      for (const day of weeks.flat()) {
        if (day.date < item.startDate || day.date > item.lastDate) continue
        const list = byDay.get(day.date)
        if (list) list.push(item)
        else byDay.set(day.date, [item])
      }
    }
    const preview = this.preview()
    this.linesPerRow = 7

    return h('div', { key: 'month', class: 'event-calendar-month', role: 'grid', 'aria-label': this.title('month', anchor, locale), 'data-week-numbers': showWeekNumbers ? 'true' : undefined },
      h('div', { class: 'event-calendar-weekdays', role: 'row' },
        showWeekNumbers && h('div', { class: 'event-calendar-weekday', role: 'columnheader' }, labels.week),
        weeks[0]!.map(({ date }) => h('div', { class: 'event-calendar-weekday', role: 'columnheader', 'aria-label': heading(date, 'long') }, heading(date, 'short')))),
      weeks.map(week => {
        const number = isoWeekNumber(week[0]!.date)
        return h('div', { key: week[0]!.date, class: 'event-calendar-month-row', role: 'row' },
          showWeekNumbers && h('div', { class: 'event-calendar-week-number', role: 'rowheader', 'aria-label': labels.weekNumber(number) }, String(number)),
          week.map(day => {
            const line = [`day:${day.date}`]
            const items = [...byDay.get(day.date) ?? []].sort((a, b) => Number(b.allDay) - Number(a.allDay))
            const number = this.dayButton(day.date, { class: 'event-calendar-day-number', 'aria-label': labels.openDay(formatDayHeading(day.date, locale, { weekday: 'long', month: 'long' })) + (day.isToday ? `, ${labels.today}` : '') },
              String(day.dayNumber), day.isToday && h('span', { class: 'event-calendar-today-text' }, labels.today))
            const visible = items.slice(0, monthEvents).map(item => {
              line.push(stopKey(item.id, day.date))
              if (item.allDay) return this.eventNode(item, day.date, { class: 'event-calendar-month-event' }, labels.allDay, [])
              const [segment] = layoutNormalizedDay([item], day.date, { timeZone, locale })
              const notes = [segment?.continuesBefore && labels.continuesBefore, segment?.continuesAfter && labels.continuesAfter].filter(note => typeof note === 'string')
              return this.eventNode(item, day.date, { class: 'event-calendar-month-event' }, segment ? this.times(segment) : '', notes)
            })
            const hidden = items.length - visible.length
            let more: ViewNode | undefined
            if (hidden > 0) {
              const key = `more:${day.date}`
              line.push(key)
              more = h('button', { key, class: 'event-calendar-more', type: 'button', 'data-open-day': day.date, 'data-schedule-stop': key, 'data-schedule-part': 'open' }, labels.moreEvents(hidden))
              this.stop(key, undefined, [more])
            }
            this.lines.push(line)
            const over = preview && preview.startDate <= day.date && preview.lastDate >= day.date
            return h('div', {
              key: day.date, class: 'event-calendar-day-cell', role: 'gridcell', 'data-drop-day': day.date,
              'data-outside': day.inCurrentMonth ? undefined : 'true', 'data-today': day.isToday ? 'true' : undefined, 'data-drop-over': over ? 'true' : undefined,
            }, number, visible.length > 0 && h('div', { class: 'event-calendar-day-events', role: 'list' }, visible), more)
          }))
      }))
  }

  private timeView(locale: string): ViewNode {
    const { labels, options, today, normalized, internalDate: anchor } = this
    const { timeZone } = options
    const days = this.internalView === 'week' ? buildWeekDays(anchor, { locale, firstDayOfWeek: options.firstDayOfWeek }) : [parseCalendarDateSafe(anchor)?.toString() ?? today]
    const visible = normalized.filter(item => item.lastDate >= days[0]! && item.startDate <= days.at(-1)!)
    const timed = days.map(day => layoutNormalizedDay(
      visible.filter(item => !item.allDay && item.startDate <= day && item.lastDate >= day), day, { timeZone, locale, minVisualMinutes: shortestEvent },
    ))
    const preview = this.preview()
    const { startHour = 0, endHour = 24 } = options
    const axis = this.axis = createTimeAxis(days, timed.flat(), { timeZone, locale, startHour, endHour })
    const allDay = layoutNormalizedAllDay(visible, days)
    const lines = days.map(day => [`day:${day}`])

    const head = h('div', { key: 'head', class: 'event-calendar-time-head' },
      h('div', { class: 'event-calendar-gutter-head' }),
      days.map(day => h('div', { key: day, class: 'event-calendar-col-head', 'data-today': day === today ? 'true' : undefined },
        this.dayButton(day, { class: 'event-calendar-col-head-btn' }, formatDayHeading(day, locale), day === today && h('span', { class: 'event-calendar-today-text' }, ` ${labels.today}`)))))

    const bars = allDay.spans.map(span => {
      lines[span.startColumn]!.push(stopKey(span.id, span.startDay))
      const notes = [span.continuesBefore && labels.continuesBefore, span.continuesAfter && labels.continuesAfter].filter(note => typeof note === 'string')
      const until = span.span > 1 ? ` – ${formatDayHeading(span.endDay, locale, { weekday: 'long', month: 'long' })}` : ''
      return this.eventNode({ event: span.event, allDay: true }, span.startDay, {
        class: 'event-calendar-allday-event',
        style: `grid-column: ${span.startColumn + 1} / span ${span.span}; grid-row: ${span.track + 1};`,
        'data-continues-before': span.continuesBefore ? 'true' : undefined,
        'data-continues-after': span.continuesAfter ? 'true' : undefined,
      }, `${labels.allDay}${until}`, notes)
    })
    const [previewBar] = preview?.allDay ? layoutNormalizedAllDay([preview], days).spans : []

    const columns = days.map((day, at) => {
      const place = (segment: DayTimeSegment) => {
        const start = axis.position(day, segment.startMinute)
        return { start, size: Math.max(0, axis.position(day, segment.visualEndMinute, true) - start) }
      }
      const style = ({ start, size }: { start: number; size: number }, inline = '') =>
        `inset-block-start: ${percent(start / axis.rows.length)}; block-size: max(1.75rem, ${percent(size / axis.rows.length)});${inline}`
      const cards = timed[at]!.map(segment => {
        lines[at]!.push(stopKey(segment.id, day))
        const notes = [segment.continuesBefore && labels.continuesBefore, segment.continuesAfter && labels.continuesAfter].filter(note => typeof note === 'string')
        return this.eventNode({ event: segment.event, allDay: false }, day, {
          class: 'event-calendar-timed-event',
          style: style(place(segment), ` inset-inline-start: ${percent(segment.lane / segment.laneCount)}; inline-size: ${percent(segment.laneSpan / segment.laneCount)};`),
          'data-lane': String(segment.lane),
          'data-lanes': String(segment.laneCount),
          'data-continues-before': segment.continuesBefore ? 'true' : undefined,
          'data-continues-after': segment.continuesAfter ? 'true' : undefined,
        }, this.times(segment), notes)
      })
      const [shadow] = preview && !preview.allDay ? layoutNormalizedDay([preview], day, { timeZone, locale }) : []
      return h('div', { key: day, class: 'event-calendar-day-column', 'data-drop-day': day, 'data-today': day === today ? 'true' : undefined, 'data-drop-over': shadow ? 'true' : undefined },
        h('div', { class: 'event-calendar-slots', 'aria-hidden': 'true' },
          axis.rows.map((row, index) => h('div', { key: row.key, class: 'event-calendar-slot', 'data-skipped': axis.has(day, index) ? undefined : 'true' }))),
        h('div', { class: 'event-calendar-events-layer', role: cards.length > 0 ? 'list' : undefined, 'aria-label': cards.length > 0 ? formatDayHeading(day, locale, { weekday: 'long', month: 'long' }) : undefined }, cards),
        shadow && h('div', { key: 'preview', class: 'event-calendar-preview', 'aria-hidden': 'true', style: style(place(shadow)) }, this.times(shadow)))
    })
    this.lines = lines

    return h('div', { key: 'time', class: 'event-calendar-timegrid', style: `--cal-days: ${days.length};` },
      head,
      h('div', { key: 'all-day', class: 'event-calendar-allday-row' },
        h('div', { class: 'event-calendar-allday-label' }, labels.allDay),
        h('div', { class: 'event-calendar-allday-tracks', role: bars.length > 0 ? 'list' : undefined, 'aria-label': bars.length > 0 ? labels.allDay : undefined },
          bars,
          previewBar && h('div', { key: 'preview', class: 'event-calendar-preview', 'aria-hidden': 'true', style: `grid-column: ${previewBar.startColumn + 1} / span ${previewBar.span}; grid-row: ${allDay.trackCount + 1};` }, preview!.event.title))),
      visible.length === 0 && h('p', { key: 'empty', class: 'event-calendar-empty' }, labels.noEvents),
      h('div', { key: 'body', class: 'event-calendar-time-body' },
        h('div', { class: 'event-calendar-time-gutter' }, axis.rows.map(row =>
          h('div', { key: row.key, class: 'event-calendar-hour-label', 'data-repeated': row.repeated ? 'true' : undefined }, row.repeated ? labels.repeatedHour(row.label) : row.label))),
        h('div', { class: 'event-calendar-day-columns' }, columns)))
  }
}

const percent = (part: number) => `${Number((part * 100).toFixed(4))}%`
