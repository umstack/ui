import { Announcer } from './announcer.js'
import { dateLocale } from './date.js'
import {
  formatDayHeading,
  groupEventsByDay,
  shiftScheduleDate,
} from './event-layout.js'
import type { ScheduleEvent } from './event-layout.js'

export interface AgendaListMoveEvent {
  eventId: string
  start: string
  end?: string
  allDay: boolean
}

export interface AgendaListLabels {
  allDay: string
  today: string
  empty: string
  emptyDay: string
  continuesBefore: string
  continuesAfter: string
  movePreviousDay: (title: string) => string
  moveNextDay: (title: string) => string
  movedTo: (title: string, target: string) => string
  eventCount: (count: number) => string
}

export interface AgendaListOptions {
  events?: readonly ScheduleEvent[]
  /** Optional start of visible date window (`YYYY-MM-DD`). */
  startDate?: string
  /** Optional end of visible date window (`YYYY-MM-DD`). */
  endDate?: string
  /** Include days with no events inside `[startDate..endDate]`. */
  showEmptyDays?: boolean
  /** Reference "today" ISO date (`YYYY-MM-DD`). */
  today?: string
  locale?: string
  timeZone?: string
  /** Heading level for day group headings (2..6). Defaults to 3. */
  headingLevel?: number
  label?: string
  /** Hides day-shift action buttons when `onEventMove` is set. */
  readOnly?: boolean
  onSelectEvent?: (event: ScheduleEvent) => void
  onEventMove?: (move: AgendaListMoveEvent) => void
  labels?: Partial<AgendaListLabels>
}

export const defaultAgendaListLabels: AgendaListLabels = {
  allDay: 'All day',
  today: 'Today',
  empty: 'No upcoming events.',
  emptyDay: 'No events on this day.',
  continuesBefore: 'Continues from previous day',
  continuesAfter: 'Continues next day',
  movePreviousDay: title => `Move ${title} to previous day`,
  moveNextDay: title => `Move ${title} to next day`,
  movedTo: (title, target) => `Requested move for ${title} to ${target}.`,
  eventCount: count => `${count} ${count === 1 ? 'event' : 'events'}`,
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

export class AgendaListController {
  private readonly root: HTMLElement
  private readonly readOptions: () => AgendaListOptions
  private readonly announcer = new Announcer()
  private abort: AbortController | undefined

  constructor(root: HTMLElement, readOptions: () => AgendaListOptions) {
    this.root = root
    this.readOptions = readOptions
  }

  connect(): void {
    this.disconnect()
    this.abort = new AbortController()
    this.root.addEventListener('keydown', this.handleKeyDown, { signal: this.abort.signal })
    this.sync()
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
    this.announcer.dispose()
  }

  sync(): void {
    this.render(this.readOptions())
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null
    if (!target?.classList.contains('agenda-list-item-btn')) return
    const items = [...this.root.querySelectorAll<HTMLButtonElement>('.agenda-list-item-btn')]
    const idx = items.indexOf(target as HTMLButtonElement)
    if (idx === -1) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      items[Math.min(items.length - 1, idx + 1)]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      items[Math.max(0, idx - 1)]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      items[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      items[items.length - 1]?.focus()
    }
  }

  private shiftEventDay(options: AgendaListOptions, event: ScheduleEvent, allDay: boolean, deltaDays: -1 | 1): void {
    if (options.readOnly || event.locked || !options.onEventMove) return
    const nextStart = shiftScheduleDate(event.start, deltaDays, 0, options.timeZone)
    const nextEnd = event.end ? shiftScheduleDate(event.end, deltaDays, 0, options.timeZone) : undefined
    const labels = { ...defaultAgendaListLabels, ...options.labels }
    this.announcer.announce(labels.movedTo(event.title, nextStart))
    options.onEventMove({ eventId: event.id, start: nextStart, end: nextEnd, allDay })
  }

  private render(options: AgendaListOptions): void {
    const labels = { ...defaultAgendaListLabels, ...options.labels }
    const loc = dateLocale(options.locale)
    const level = Math.max(2, Math.min(6, Math.round(options.headingLevel ?? 3)))
    const groups = groupEventsByDay(options.events ?? [], {
      timeZone: options.timeZone,
      locale: loc,
      startDate: options.startDate,
      endDate: options.endDate,
      today: options.today,
      showEmptyDays: options.showEmptyDays,
    })

    if (options.readOnly) this.root.dataset.readOnly = 'true'
    else delete this.root.dataset.readOnly

    if (groups.length === 0) {
      this.root.replaceChildren(el('p', 'agenda-list-empty', labels.empty))
      return
    }

    const dayList = el('ol', 'agenda-list-days')

    for (const group of groups) {
      const dayLi = el('li', 'agenda-list-day')
      dayLi.dataset.date = group.date
      if (group.isToday) dayLi.dataset.today = 'true'

      const header = el('div', 'agenda-list-day-header')
      const heading = el('div', 'agenda-list-day-heading')
      heading.setAttribute('role', 'heading')
      heading.setAttribute('aria-level', String(level))

      const timeEl = el('time', 'agenda-list-day-date', formatDayHeading(group.date, loc, { weekday: 'long', month: 'long', day: 'numeric' }))
      timeEl.setAttribute('datetime', group.date)
      heading.append(timeEl)

      if (group.isToday) {
        heading.append(el('span', 'agenda-list-today-badge', labels.today))
      }

      const totalCount = group.allDay.length + group.timed.length
      const countEl = el('span', 'agenda-list-day-count', labels.eventCount(totalCount))
      header.append(heading, countEl)
      dayLi.append(header)

      if (totalCount === 0) {
        dayLi.append(el('p', 'agenda-list-day-empty', labels.emptyDay))
      } else {
        const itemsOl = el('ol', 'agenda-list-items')
        const canShift = !options.readOnly && Boolean(options.onEventMove)

        const appendRow = (
          event: ScheduleEvent,
          timeText: string,
          allDay: boolean,
          notes: string[],
        ) => {
          const itemLi = el('li', 'agenda-list-item')
          itemLi.dataset.eventId = event.id
          itemLi.dataset.color = event.color ?? (allDay ? 'secondary' : 'primary')
          if (allDay) itemLi.dataset.allDay = 'true'

          const btn = el('button', 'agenda-list-item-btn')
          btn.type = 'button'
          const timeBadge = el('span', 'agenda-list-item-time', timeText)
          const body = el('span', 'agenda-list-item-body')
          body.append(el('span', 'agenda-list-item-title', event.title))
          const metaParts = [event.location, event.description, ...notes].filter(Boolean)
          if (metaParts.length > 0) {
            body.append(el('span', 'agenda-list-item-meta', metaParts.join(' · ')))
          }
          btn.append(timeBadge, body)
          btn.addEventListener('click', () => options.onSelectEvent?.(event))
          itemLi.append(btn)

          if (canShift && !event.locked) {
            const actions = el('div', 'agenda-list-item-actions')
            const prevBtn = el('button', 'agenda-list-shift-btn', '‹')
            prevBtn.type = 'button'
            prevBtn.dataset.shift = 'prev'
            prevBtn.setAttribute('aria-label', labels.movePreviousDay(event.title))
            prevBtn.addEventListener('click', () => this.shiftEventDay(options, event, allDay, -1))

            const nextBtn = el('button', 'agenda-list-shift-btn', '›')
            nextBtn.type = 'button'
            nextBtn.dataset.shift = 'next'
            nextBtn.setAttribute('aria-label', labels.moveNextDay(event.title))
            nextBtn.addEventListener('click', () => this.shiftEventDay(options, event, allDay, 1))

            actions.append(prevBtn, nextBtn)
            itemLi.append(actions)
          }

          itemsOl.append(itemLi)
        }

        for (const event of group.allDay) {
          appendRow(event, labels.allDay, true, [])
        }
        for (const seg of group.timed) {
          const notes: string[] = []
          if (seg.continuesBefore) notes.push(labels.continuesBefore)
          if (seg.continuesAfter) notes.push(labels.continuesAfter)
          appendRow(seg.event, `${seg.startLabel}–${seg.endLabel}`, false, notes)
        }
        dayLi.append(itemsOl)
      }

      dayList.append(dayLi)
    }

    this.root.replaceChildren(dayList)
  }
}
