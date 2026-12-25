import { DateFormatter } from '@internationalized/date'
import type { DayOfWeek } from '@internationalized/date'
import { Announcer } from './announcer.js'
import { dateLocale } from './date.js'
import { inlineArrowStep } from './direction.js'
import {
  buildMonthGrid,
  buildWeekDays,
  formatDayHeading,
  getDayHourSlots,
  layoutAllDayEvents,
  layoutDayEvents,
  normalizeScheduleEvents,
  parseCalendarDateSafe,
  shiftScheduleDate,
  todayIsoDate,
} from './event-layout.js'
import type { ScheduleEvent } from './event-layout.js'

export type EventCalendarView = 'month' | 'week' | 'day'

export interface EventCalendarMoveEvent {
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
  movedTo: (title: string, target: string) => string
  cancelled: (title: string) => string
  keyboardInstructions: string
  openDay: (dateLabel: string) => string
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
  startHour?: number
  endHour?: number
  /** Minutes per move step in week/day view. Defaults to 30. */
  stepMinutes?: number
  /** Accessible name for the calendar region. */
  label?: string
  /** Hides move handles and rescheduling menus. */
  readOnly?: boolean
  onSelectEvent?: (event: ScheduleEvent) => void
  onEventMove?: (move: EventCalendarMoveEvent) => void
  labels?: Partial<EventCalendarLabels>
}

export const defaultEventCalendarLabels: EventCalendarLabels = {
  previous: 'Previous period',
  next: 'Next period',
  today: 'Today',
  viewGroup: 'Calendar view',
  month: 'Month',
  week: 'Week',
  day: 'Day',
  allDay: 'All day',
  noEvents: 'No events scheduled.',
  moreEvents: count => `+${count} more`,
  moveHandle: title => `Move ${title}`,
  moveMenu: title => `Reschedule ${title}`,
  moveEarlier: 'Move earlier',
  moveLater: 'Move later',
  movePreviousDay: 'Move to previous day',
  moveNextDay: 'Move to next day',
  extendDuration: 'Extend duration',
  shortenDuration: 'Shorten duration',
  continuesBefore: 'Continues from previous day',
  continuesAfter: 'Continues into next day',
  lifted: (title, target) => `Picked up ${title}. Target: ${target}. Use arrow keys, Enter to drop, Escape to cancel.`,
  movedTo: (title, target) => `Requested move for ${title} to ${target}.`,
  cancelled: title => `Move cancelled for ${title}.`,
  keyboardInstructions: 'Press Space or Enter to pick up, arrow keys to reschedule, Space or Enter to drop, Escape to cancel.',
  openDay: dateLabel => `Open day ${dateLabel}`,
}

interface KeyboardGrab {
  eventId: string
  deltaDays: number
  deltaMinutes: number
}

interface PointerDrag {
  eventId: string
  pointerId: number
  startX: number
  startY: number
  active: boolean
  targetDay?: string
  targetMinuteOffset?: number
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

export class EventCalendarController {
  private readonly root: HTMLElement
  private readonly readOptions: () => EventCalendarOptions
  private readonly announcer = new Announcer()
  private abort: AbortController | undefined
  private internalView: EventCalendarView
  private internalDate: string
  private openMenuEventId: string | undefined
  private grab: KeyboardGrab | undefined
  private pointerDrag: PointerDrag | undefined
  private restoreFocusSelector: string | undefined

  constructor(root: HTMLElement, readOptions: () => EventCalendarOptions) {
    this.root = root
    this.readOptions = readOptions
    const initial = readOptions()
    this.internalView = initial.view ?? initial.defaultView ?? 'week'
    this.internalDate = initial.date ?? initial.defaultDate ?? initial.today ?? todayIsoDate(initial.timeZone)
  }

  connect(): void {
    this.disconnect()
    this.abort = new AbortController()
    const { signal } = this.abort
    this.root.addEventListener('keydown', this.handleKeyDown, { signal })
    this.root.addEventListener('pointerdown', this.handlePointerDown, { signal })
    document.addEventListener('pointermove', this.handlePointerMove, { signal })
    document.addEventListener('pointerup', this.handlePointerUp, { signal })
    document.addEventListener('pointercancel', this.handlePointerCancel, { signal })
    document.addEventListener('click', this.handleDocumentClick, { signal })
    this.sync()
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
    this.pointerDrag = undefined
    this.announcer.dispose()
  }

  sync(): void {
    const options = this.readOptions()
    if (options.view !== undefined) this.internalView = options.view
    if (options.date !== undefined) this.internalDate = options.date
    if (options.readOnly) {
      this.openMenuEventId = undefined
      this.grab = undefined
      this.pointerDrag = undefined
    }
    this.render(options)
  }

  private labels(options: EventCalendarOptions): EventCalendarLabels {
    return { ...defaultEventCalendarLabels, ...options.labels }
  }

  private activeView(options: EventCalendarOptions): EventCalendarView {
    return options.view ?? this.internalView
  }

  private activeDate(options: EventCalendarOptions): string {
    return options.date ?? this.internalDate
  }

  private setView(next: EventCalendarView): void {
    const options = this.readOptions()
    const current = this.activeView(options)
    if (next === current) return
    if (options.view === undefined) this.internalView = next
    this.openMenuEventId = undefined
    this.grab = undefined
    options.onViewChange?.(next)
    this.render(this.readOptions())
  }

  private setDate(next: string): void {
    const options = this.readOptions()
    if (options.date === undefined) this.internalDate = next
    this.openMenuEventId = undefined
    this.grab = undefined
    options.onDateChange?.(next)
    this.render(this.readOptions())
  }

  private stepPeriod(direction: -1 | 1): void {
    const options = this.readOptions()
    const view = this.activeView(options)
    const current = parseCalendarDateSafe(this.activeDate(options))
    if (!current) return
    const next = view === 'month'
      ? current.add({ months: direction }).toString()
      : view === 'week'
        ? current.add({ days: direction * 7 }).toString()
        : current.add({ days: direction }).toString()
    this.setDate(next)
  }

  private findEvent(options: EventCalendarOptions, eventId: string): ScheduleEvent | undefined {
    return (options.events ?? []).find(e => e.id === eventId)
  }

  private requestShift(
    eventId: string,
    deltaDays: number,
    deltaMinutes: number,
    resizeDeltaMinutes = 0,
  ): void {
    const options = this.readOptions()
    if (options.readOnly) return
    const event = this.findEvent(options, eventId)
    if (!event || event.locked) return
    const normalized = normalizeScheduleEvents([event], { timeZone: options.timeZone })[0]
    if (!normalized) return

    let nextStart = event.start
    let nextEnd = event.end
    const step = Math.max(5, options.stepMinutes ?? 30)

    if (resizeDeltaMinutes !== 0) {
      if (normalized.allDay) {
        const dayDelta = resizeDeltaMinutes > 0 ? 1 : -1
        const currentEnd = event.end ?? event.start
        const candidate = shiftScheduleDate(currentEnd, dayDelta, 0, options.timeZone)
        nextEnd = candidate < event.start ? event.start : candidate
      } else {
        const baseEnd = event.end ?? shiftScheduleDate(event.start, 0, 60, options.timeZone)
        const candidate = shiftScheduleDate(baseEnd, 0, resizeDeltaMinutes, options.timeZone)
        const minEnd = shiftScheduleDate(event.start, 0, step, options.timeZone)
        nextEnd = candidate < minEnd ? minEnd : candidate
      }
    } else {
      const minuteShift = normalized.allDay ? 0 : deltaMinutes
      nextStart = shiftScheduleDate(event.start, deltaDays, minuteShift, options.timeZone)
      if (event.end) {
        nextEnd = shiftScheduleDate(event.end, deltaDays, minuteShift, options.timeZone)
      }
    }

    const labels = this.labels(options)
    this.announcer.announce(labels.movedTo(event.title, nextStart))
    options.onEventMove?.({
      eventId: event.id,
      start: nextStart,
      end: nextEnd,
      allDay: normalized.allDay,
    })
  }

  private readonly handleDocumentClick = (event: MouseEvent): void => {
    if (!this.openMenuEventId) return
    const target = event.target as Node | null
    if (target && this.root.contains(target)) {
      const insideMenu = (target as Element).closest?.('.event-calendar-menu, [data-calendar-menu-trigger]')
      if (insideMenu) return
    }
    this.openMenuEventId = undefined
    this.render(this.readOptions())
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const options = this.readOptions()
    const labels = this.labels(options)
    const target = event.target as HTMLElement | null

    if (this.openMenuEventId && event.key === 'Escape') {
      const id = this.openMenuEventId
      this.openMenuEventId = undefined
      event.preventDefault()
      this.restoreFocusSelector = `[data-calendar-menu-trigger="${CSS.escape(id)}"]`
      this.render(options)
      return
    }

    if (this.openMenuEventId && target?.closest('.event-calendar-menu')) {
      const items = [...this.root.querySelectorAll<HTMLButtonElement>('.event-calendar-menu [role="menuitem"]')]
      const currentIdx = items.indexOf(target as HTMLButtonElement)
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        if (items.length > 0) {
          const nextIdx = (currentIdx + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
          items[nextIdx]?.focus()
        }
        return
      }
    }

    if (this.grab) {
      const grabbedEvent = this.findEvent(options, this.grab.eventId)
      if (!grabbedEvent) {
        this.grab = undefined
        return
      }
      const step = Math.max(5, options.stepMinutes ?? 30)
      const inlineStep = inlineArrowStep(event.key, this.root)
      if (inlineStep !== undefined) {
        event.preventDefault()
        this.grab.deltaDays += inlineStep
        const preview = shiftScheduleDate(grabbedEvent.start, this.grab.deltaDays, this.grab.deltaMinutes, options.timeZone)
        this.announcer.announce(labels.lifted(grabbedEvent.title, preview))
        this.render(options)
        return
      }
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault()
        const view = this.activeView(options)
        if (view === 'month') {
          this.grab.deltaDays += event.key === 'ArrowDown' ? 7 : -7
        } else {
          this.grab.deltaMinutes += event.key === 'ArrowDown' ? step : -step
        }
        const preview = shiftScheduleDate(grabbedEvent.start, this.grab.deltaDays, this.grab.deltaMinutes, options.timeZone)
        this.announcer.announce(labels.lifted(grabbedEvent.title, preview))
        this.render(options)
        return
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        const { eventId, deltaDays, deltaMinutes } = this.grab
        this.grab = undefined
        this.restoreFocusSelector = `[data-calendar-handle="${CSS.escape(eventId)}"]`
        if (deltaDays !== 0 || deltaMinutes !== 0) {
          this.requestShift(eventId, deltaDays, deltaMinutes)
        } else {
          this.announcer.announce(labels.cancelled(grabbedEvent.title))
        }
        this.render(this.readOptions())
        return
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        const id = this.grab.eventId
        this.grab = undefined
        this.announcer.announce(labels.cancelled(grabbedEvent.title))
        this.restoreFocusSelector = `[data-calendar-handle="${CSS.escape(id)}"]`
        this.render(options)
        return
      }
    }
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return
    const options = this.readOptions()
    if (options.readOnly) return
    const target = event.target as HTMLElement | null
    const handle = target?.closest<HTMLElement>('[data-calendar-handle]')
    const eventNode = handle ? handle.closest<HTMLElement>('[data-event-id]') : target?.closest<HTMLElement>('[data-event-id]')
    if (!eventNode) return
    if (target?.closest('[data-calendar-menu-trigger], .event-calendar-menu')) return
    const eventId = eventNode.dataset.eventId
    if (!eventId) return
    const item = this.findEvent(options, eventId)
    if (!item || item.locked) return

    this.pointerDrag = {
      eventId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
    }
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const drag = this.pointerDrag
    if (!drag || drag.pointerId !== event.pointerId) return
    const dx = Math.abs(event.clientX - drag.startX)
    const dy = Math.abs(event.clientY - drag.startY)
    if (!drag.active && dx < 4 && dy < 4) return
    drag.active = true
    this.root.dataset.dragging = 'true'

    const under = document.elementFromPoint?.(event.clientX, event.clientY) as HTMLElement | null
    const dayCell = under?.closest<HTMLElement>('[data-drop-day]')
    const slotCell = under?.closest<HTMLElement>('[data-drop-minute]')
    drag.targetDay = dayCell?.dataset.dropDay
    drag.targetMinuteOffset = slotCell?.dataset.dropMinute ? Number(slotCell.dataset.dropMinute) : undefined

    for (const node of this.root.querySelectorAll<HTMLElement>('[data-drop-over]')) {
      delete node.dataset.dropOver
    }
    if (dayCell) dayCell.dataset.dropOver = 'true'
  }

  private readonly handlePointerUp = (event: PointerEvent): void => {
    const drag = this.pointerDrag
    if (!drag || drag.pointerId !== event.pointerId) return
    this.pointerDrag = undefined
    delete this.root.dataset.dragging
    for (const node of this.root.querySelectorAll<HTMLElement>('[data-drop-over]')) {
      delete node.dataset.dropOver
    }
    if (!drag.active || !drag.targetDay) return

    const options = this.readOptions()
    const item = this.findEvent(options, drag.eventId)
    if (!item || item.locked) return
    const normalized = normalizeScheduleEvents([item], { timeZone: options.timeZone })[0]
    if (!normalized) return

    const dayDelta = Math.round(
      (parseCalendarDateSafe(drag.targetDay)!.toDate('UTC').getTime()
        - parseCalendarDateSafe(normalized.startDate)!.toDate('UTC').getTime()) / 86_400_000,
    )
    let minuteDelta = 0
    if (!normalized.allDay && drag.targetMinuteOffset !== undefined) {
      const currentMinutes = normalized.startZoned.hour * 60 + normalized.startZoned.minute
      minuteDelta = drag.targetMinuteOffset - currentMinutes
    }
    if (dayDelta !== 0 || minuteDelta !== 0) {
      this.requestShift(item.id, dayDelta, minuteDelta)
    }
  }

  private readonly handlePointerCancel = (): void => {
    this.pointerDrag = undefined
    delete this.root.dataset.dragging
    for (const node of this.root.querySelectorAll<HTMLElement>('[data-drop-over]')) {
      delete node.dataset.dropOver
    }
  }

  private formatTitle(options: EventCalendarOptions, view: EventCalendarView, anchorIso: string): string {
    const loc = dateLocale(options.locale)
    const anchor = parseCalendarDateSafe(anchorIso)
    if (!anchor) return anchorIso
    if (view === 'month') {
      return new DateFormatter(loc, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(anchor.toDate('UTC'))
    }
    if (view === 'day') {
      return new DateFormatter(loc, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(anchor.toDate('UTC'))
    }
    const week = buildWeekDays(anchorIso, { locale: loc, firstDayOfWeek: options.firstDayOfWeek })
    const start = parseCalendarDateSafe(week[0]!)!
    const end = parseCalendarDateSafe(week[6]!)!
    const fmt = new DateFormatter(loc, { month: 'short', day: 'numeric', timeZone: 'UTC' })
    const yearFmt = new DateFormatter(loc, { year: 'numeric', timeZone: 'UTC' })
    return `${fmt.format(start.toDate('UTC'))} – ${fmt.format(end.toDate('UTC'))}, ${yearFmt.format(end.toDate('UTC'))}`
  }

  private buildEventActions(
    options: EventCalendarOptions,
    event: ScheduleEvent,
    isAllDay: boolean,
  ): HTMLElement {
    const labels = this.labels(options)
    const controls = el('div', 'event-calendar-event-controls')

    const handleBtn = el('button', 'event-calendar-control event-calendar-handle')
    handleBtn.type = 'button'
    handleBtn.dataset.calendarHandle = event.id
    handleBtn.setAttribute('aria-label', labels.moveHandle(event.title))
    handleBtn.setAttribute('aria-description', labels.keyboardInstructions)
    handleBtn.setAttribute('aria-pressed', this.grab?.eventId === event.id ? 'true' : 'false')
    handleBtn.textContent = '↕'
    if (event.locked) {
      handleBtn.disabled = true
    } else {
      handleBtn.addEventListener('click', ev => {
        ev.stopPropagation()
        if (this.grab?.eventId === event.id) {
          const { deltaDays, deltaMinutes } = this.grab
          this.grab = undefined
          if (deltaDays !== 0 || deltaMinutes !== 0) {
            this.requestShift(event.id, deltaDays, deltaMinutes)
          } else {
            this.announcer.announce(labels.cancelled(event.title))
          }
        } else {
          this.openMenuEventId = undefined
          this.grab = { eventId: event.id, deltaDays: 0, deltaMinutes: 0 }
          this.announcer.announce(labels.lifted(event.title, event.start))
        }
        this.restoreFocusSelector = `[data-calendar-handle="${CSS.escape(event.id)}"]`
        this.render(this.readOptions())
      })
    }

    const menuBtn = el('button', 'event-calendar-control event-calendar-menu-btn')
    menuBtn.type = 'button'
    menuBtn.dataset.calendarMenuTrigger = event.id
    menuBtn.setAttribute('aria-label', labels.moveMenu(event.title))
    menuBtn.setAttribute('aria-haspopup', 'menu')
    const menuOpen = this.openMenuEventId === event.id
    menuBtn.setAttribute('aria-expanded', String(menuOpen))
    menuBtn.textContent = '⋯'
    if (event.locked) {
      menuBtn.disabled = true
    } else {
      menuBtn.addEventListener('click', ev => {
        ev.stopPropagation()
        this.grab = undefined
        this.openMenuEventId = menuOpen ? undefined : event.id
        this.restoreFocusSelector = menuOpen
          ? `[data-calendar-menu-trigger="${CSS.escape(event.id)}"]`
          : '.event-calendar-menu [role="menuitem"]'
        this.render(this.readOptions())
      })
    }

    controls.append(handleBtn, menuBtn)

    if (menuOpen && !event.locked) {
      const step = Math.max(5, options.stepMinutes ?? 30)
      const menu = el('div', 'event-calendar-menu')
      menu.setAttribute('role', 'menu')
      menu.setAttribute('aria-label', labels.moveMenu(event.title))

      const items: { key: string; label: string; run: () => void }[] = []
      if (!isAllDay) {
        items.push(
          { key: 'earlier', label: labels.moveEarlier, run: () => this.requestShift(event.id, 0, -step) },
          { key: 'later', label: labels.moveLater, run: () => this.requestShift(event.id, 0, step) },
        )
      }
      items.push(
        { key: 'prev-day', label: labels.movePreviousDay, run: () => this.requestShift(event.id, -1, 0) },
        { key: 'next-day', label: labels.moveNextDay, run: () => this.requestShift(event.id, 1, 0) },
        { key: 'extend', label: labels.extendDuration, run: () => this.requestShift(event.id, 0, 0, step) },
        { key: 'shorten', label: labels.shortenDuration, run: () => this.requestShift(event.id, 0, 0, -step) },
      )

      for (const action of items) {
        const btn = el('button', 'event-calendar-menu-item', action.label)
        btn.type = 'button'
        btn.setAttribute('role', 'menuitem')
        btn.dataset.action = action.key
        btn.addEventListener('click', ev => {
          ev.stopPropagation()
          this.openMenuEventId = undefined
          this.restoreFocusSelector = `[data-calendar-menu-trigger="${CSS.escape(event.id)}"]`
          action.run()
          this.render(this.readOptions())
        })
        menu.append(btn)
      }
      controls.append(menu)
    }

    return controls
  }

  private render(options: EventCalendarOptions): void {
    const view = this.activeView(options)
    const anchor = this.activeDate(options)
    const loc = dateLocale(options.locale)
    const tz = options.timeZone
    const labels = this.labels(options)
    const todayStr = options.today ?? todayIsoDate(tz)
    const events = options.events ?? []

    this.root.dataset.view = view
    if (options.readOnly) this.root.dataset.readOnly = 'true'
    else delete this.root.dataset.readOnly

    const fragment = document.createDocumentFragment()

    // Toolbar
    const toolbar = el('div', 'event-calendar-toolbar')
    const navGroup = el('div', 'event-calendar-nav')
    const prevBtn = el('button', 'event-calendar-nav-btn', '‹')
    prevBtn.type = 'button'
    prevBtn.dataset.nav = 'prev'
    prevBtn.setAttribute('aria-label', labels.previous)
    prevBtn.addEventListener('click', () => this.stepPeriod(-1))

    const todayBtn = el('button', 'event-calendar-nav-btn event-calendar-today-btn', labels.today)
    todayBtn.type = 'button'
    todayBtn.dataset.nav = 'today'
    todayBtn.addEventListener('click', () => this.setDate(todayStr))

    const nextBtn = el('button', 'event-calendar-nav-btn', '›')
    nextBtn.type = 'button'
    nextBtn.dataset.nav = 'next'
    nextBtn.setAttribute('aria-label', labels.next)
    nextBtn.addEventListener('click', () => this.stepPeriod(1))

    navGroup.append(prevBtn, todayBtn, nextBtn)

    const title = el('h2', 'event-calendar-title', this.formatTitle(options, view, anchor))
    title.setAttribute('aria-live', 'polite')

    const viewSwitch = el('div', 'event-calendar-views')
    viewSwitch.setAttribute('role', 'group')
    viewSwitch.setAttribute('aria-label', labels.viewGroup)
    const viewEntries: [EventCalendarView, string][] = [
      ['month', labels.month],
      ['week', labels.week],
      ['day', labels.day],
    ]
    for (const [mode, text] of viewEntries) {
      const btn = el('button', 'event-calendar-view-btn', text)
      btn.type = 'button'
      btn.dataset.viewMode = mode
      btn.setAttribute('aria-pressed', String(view === mode))
      btn.addEventListener('click', () => this.setView(mode))
      viewSwitch.append(btn)
    }

    toolbar.append(navGroup, title, viewSwitch)
    fragment.append(toolbar)

    if (view === 'month') {
      fragment.append(this.renderMonth(options, events, anchor, loc, tz, todayStr, labels))
    } else {
      const days = view === 'week'
        ? buildWeekDays(anchor, { locale: loc, firstDayOfWeek: options.firstDayOfWeek })
        : [anchor]
      fragment.append(this.renderTimeGrid(options, events, days, loc, tz, todayStr, labels))
    }

    this.root.replaceChildren(fragment)

    if (this.restoreFocusSelector) {
      const selector = this.restoreFocusSelector
      this.restoreFocusSelector = undefined
      this.root.querySelector<HTMLElement>(selector)?.focus()
    }
  }

  private renderMonth(
    options: EventCalendarOptions,
    events: readonly ScheduleEvent[],
    anchor: string,
    loc: string,
    tz: string | undefined,
    todayStr: string,
    labels: EventCalendarLabels,
  ): HTMLElement {
    const gridWrap = el('div', 'event-calendar-month')
    gridWrap.setAttribute('role', 'grid')
    gridWrap.setAttribute('aria-label', this.formatTitle(options, 'month', anchor))

    const weeks = buildMonthGrid(anchor, {
      locale: loc,
      firstDayOfWeek: options.firstDayOfWeek,
      today: todayStr,
    })

    // Weekday header row
    const headerRow = el('div', 'event-calendar-weekdays')
    headerRow.setAttribute('role', 'row')
    const firstWeek = weeks[0] ?? []
    for (const cell of firstWeek) {
      const th = el('div', 'event-calendar-weekday', formatDayHeading(cell.date, loc, { weekday: 'short', month: undefined, day: undefined }))
      th.setAttribute('role', 'columnheader')
      headerRow.append(th)
    }
    gridWrap.append(headerRow)

    const normalized = normalizeScheduleEvents(events, { timeZone: tz })

    for (const week of weeks) {
      const weekDays = week.map(d => d.date)
      const allDayLayout = layoutAllDayEvents(events, weekDays, { timeZone: tz })
      const row = el('div', 'event-calendar-month-row')
      row.setAttribute('role', 'row')

      for (const day of week) {
        const cell = el('div', 'event-calendar-day-cell')
        cell.setAttribute('role', 'gridcell')
        cell.dataset.dropDay = day.date
        if (!day.inCurrentMonth) cell.dataset.outside = 'true'
        if (day.isToday) cell.dataset.today = 'true'

        const dayBtn = el('button', 'event-calendar-day-number', String(day.dayNumber))
        dayBtn.type = 'button'
        dayBtn.setAttribute('aria-label', labels.openDay(formatDayHeading(day.date, loc)))
        if (day.isToday) dayBtn.setAttribute('aria-current', 'date')
        dayBtn.addEventListener('click', () => {
          this.setDate(day.date)
          this.setView('day')
        })
        cell.append(dayBtn)

        const list = el('div', 'event-calendar-day-events')
        const dayAllDay = allDayLayout.spans.filter(s => s.startDay <= day.date && s.endDay >= day.date)
        const dayTimed = normalized.filter(e => !e.allDay && e.startDate <= day.date && e.endDate >= day.date)
        const combined: { event: ScheduleEvent; allDay: boolean }[] = [
          ...dayAllDay.map(s => ({ event: s.event, allDay: true })),
          ...dayTimed.map(e => ({ event: e.event, allDay: false })),
        ]

        const maxVisible = 3
        const visible = combined.slice(0, maxVisible)
        for (const item of visible) {
          const pill = el('div', 'event-calendar-event event-calendar-month-event')
          pill.dataset.eventId = item.event.id
          pill.dataset.color = item.event.color ?? 'primary'
          if (item.allDay) pill.dataset.allDay = 'true'
          if (this.grab?.eventId === item.event.id) pill.dataset.lifted = 'true'

          const selectBtn = el('button', 'event-calendar-event-btn', item.event.title)
          selectBtn.type = 'button'
          selectBtn.addEventListener('click', () => options.onSelectEvent?.(item.event))
          pill.append(selectBtn)

          if (!options.readOnly) {
            pill.append(this.buildEventActions(options, item.event, item.allDay))
          }
          list.append(pill)
        }

        if (combined.length > maxVisible) {
          const moreBtn = el('button', 'event-calendar-more', labels.moreEvents(combined.length - maxVisible))
          moreBtn.type = 'button'
          moreBtn.addEventListener('click', () => {
            this.setDate(day.date)
            this.setView('day')
          })
          list.append(moreBtn)
        }

        cell.append(list)
        row.append(cell)
      }

      gridWrap.append(row)
    }

    return gridWrap
  }

  private renderTimeGrid(
    options: EventCalendarOptions,
    events: readonly ScheduleEvent[],
    days: readonly string[],
    loc: string,
    tz: string | undefined,
    todayStr: string,
    labels: EventCalendarLabels,
  ): HTMLElement {
    const wrap = el('div', 'event-calendar-timegrid')
    wrap.style.setProperty('--cal-days', String(days.length))

    // Day headers
    const head = el('div', 'event-calendar-time-head')
    head.append(el('div', 'event-calendar-gutter-head'))
    for (const day of days) {
      const colHead = el('div', 'event-calendar-col-head')
      if (day === todayStr) colHead.dataset.today = 'true'
      const btn = el('button', 'event-calendar-col-head-btn', formatDayHeading(day, loc))
      btn.type = 'button'
      if (day === todayStr) btn.setAttribute('aria-current', 'date')
      btn.addEventListener('click', () => {
        this.setDate(day)
        this.setView('day')
      })
      colHead.append(btn)
      head.append(colHead)
    }
    wrap.append(head)

    // All-day band
    const allDayLayout = layoutAllDayEvents(events, days, { timeZone: tz })
    const allDayRow = el('div', 'event-calendar-allday-row')
    const allDayGutter = el('div', 'event-calendar-allday-label', labels.allDay)
    const allDayTracks = el('div', 'event-calendar-allday-tracks')
    allDayTracks.style.setProperty('--cal-days', String(days.length))
    allDayTracks.style.setProperty('--cal-tracks', String(Math.max(1, allDayLayout.trackCount)))

    for (const span of allDayLayout.spans) {
      const bar = el('div', 'event-calendar-event event-calendar-allday-event')
      bar.dataset.eventId = span.id
      bar.dataset.allDay = 'true'
      bar.dataset.color = span.event.color ?? 'secondary'
      if (span.continuesBefore) bar.dataset.continuesBefore = 'true'
      if (span.continuesAfter) bar.dataset.continuesAfter = 'true'
      if (this.grab?.eventId === span.id) bar.dataset.lifted = 'true'
      bar.style.gridColumn = `${span.startColumn + 1} / span ${span.span}`
      bar.style.gridRow = String(span.track + 1)

      const selectBtn = el('button', 'event-calendar-event-btn', span.event.title)
      selectBtn.type = 'button'
      selectBtn.addEventListener('click', () => options.onSelectEvent?.(span.event))
      bar.append(selectBtn)
      if (!options.readOnly) {
        bar.append(this.buildEventActions(options, span.event, true))
      }
      allDayTracks.append(bar)
    }
    allDayRow.append(allDayGutter, allDayTracks)
    wrap.append(allDayRow)

    // Timed body
    const startHour = options.startHour ?? 0
    const endHour = options.endHour ?? 24
    const referenceDay = days[0]!
    const hourSlots = getDayHourSlots(referenceDay, { timeZone: tz, locale: loc, startHour, endHour })

    const body = el('div', 'event-calendar-time-body')
    const gutter = el('div', 'event-calendar-time-gutter')
    for (const slot of hourSlots) {
      const rowLabel = el('div', 'event-calendar-hour-label', slot.isRepeated ? `${slot.label} (2)` : slot.label)
      if (slot.isRepeated) rowLabel.dataset.repeated = 'true'
      gutter.append(rowLabel)
    }
    body.append(gutter)

    const columnsWrap = el('div', 'event-calendar-day-columns')
    columnsWrap.style.setProperty('--cal-days', String(days.length))

    for (const day of days) {
      const col = el('div', 'event-calendar-day-column')
      col.dataset.dropDay = day
      if (day === todayStr) col.dataset.today = 'true'

      const daySlots = getDayHourSlots(day, { timeZone: tz, locale: loc, startHour, endHour })
      const slotsLayer = el('div', 'event-calendar-slots')
      for (const slot of daySlots) {
        const slotEl = el('div', 'event-calendar-slot')
        slotEl.dataset.dropDay = day
        slotEl.dataset.dropMinute = String(slot.offsetMinutes)
        slotsLayer.append(slotEl)
      }
      col.append(slotsLayer)

      const segments = layoutDayEvents(events, day, {
        timeZone: tz,
        locale: loc,
        startHour,
        endHour,
      })

      const eventsLayer = el('div', 'event-calendar-events-layer')
      for (const seg of segments) {
        const card = el('article', 'event-calendar-event event-calendar-timed-event')
        card.dataset.eventId = seg.id
        card.dataset.color = seg.event.color ?? 'primary'
        card.dataset.lane = String(seg.lane)
        card.dataset.lanes = String(seg.laneCount)
        if (seg.continuesBefore) card.dataset.continuesBefore = 'true'
        if (seg.continuesAfter) card.dataset.continuesAfter = 'true'
        if (this.grab?.eventId === seg.id) card.dataset.lifted = 'true'

        const widthPct = (seg.laneSpan / seg.laneCount) * 100
        const startPct = (seg.lane / seg.laneCount) * 100
        card.style.insetBlockStart = `${seg.startPercent}%`
        card.style.blockSize = `max(24px, ${Math.max(1, seg.endPercent - seg.startPercent)}%)`
        card.style.insetInlineStart = `${startPct}%`
        card.style.inlineSize = `${widthPct}%`

        const selectBtn = el('button', 'event-calendar-event-btn')
        selectBtn.type = 'button'
        const timeRange = `${seg.startLabel}–${seg.endLabel}`
        const titleSpan = el('span', 'event-calendar-event-title', seg.event.title)
        const timeSpan = el('span', 'event-calendar-event-time', timeRange)
        selectBtn.append(titleSpan, timeSpan)

        const notes: string[] = []
        if (seg.continuesBefore) notes.push(labels.continuesBefore)
        if (seg.continuesAfter) notes.push(labels.continuesAfter)
        if (notes.length > 0) {
          selectBtn.append(el('span', 'event-calendar-event-note', notes.join(' · ')))
        }
        selectBtn.addEventListener('click', () => options.onSelectEvent?.(seg.event))
        card.append(selectBtn)

        if (!options.readOnly) {
          card.append(this.buildEventActions(options, seg.event, false))
        }
        eventsLayer.append(card)
      }
      col.append(eventsLayer)
      columnsWrap.append(col)
    }

    body.append(columnsWrap)
    wrap.append(body)
    return wrap
  }
}
