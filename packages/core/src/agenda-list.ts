import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { dateLocale } from './date.js'
import {
  describeScheduleTimes,
  formatDayHeading,
  groupEventsByDay,
  moveScheduleEvent,
  normalizeScheduleEvents,
  shiftScheduleEvent,
} from './event-layout.js'
import type { NormalizedScheduleEvent, ScheduleEvent, ScheduleTimes } from './event-layout.js'
import { ScheduleController } from './schedule-controller.js'
import type { ScheduleMoveAnswer } from './schedule-controller.js'
import { h } from './view-node.js'
import type { ViewNode } from './view-node.js'

export interface AgendaListMoveEvent extends ScheduleMoveAnswer {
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
  /** The owner has not answered yet. */
  moving: (title: string, target: string) => string
  movedTo: (title: string, target: string) => string
  /** The owner refused the move. */
  returned: (title: string, target: string) => string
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
  /** Update `events` to accept the move, or leave them as they are to refuse it. Return a promise to answer later. */
  onEventMove?: (move: AgendaListMoveEvent) => unknown
  labels?: Partial<AgendaListLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

const agendaListLabels = /* @__PURE__ */ labelTable<AgendaListLabels>(({ t }) => ({
  allDay: t('agendaList.allDay', 'All day'),
  today: t('agendaList.today', 'Today'),
  empty: t('agendaList.empty', 'No upcoming events.'),
  emptyDay: t('agendaList.emptyDay', 'No events on this day.'),
  continuesBefore: t('agendaList.continuesBefore', 'Continues from previous day'),
  continuesAfter: t('agendaList.continuesAfter', 'Continues next day'),
  movePreviousDay: title => t('agendaList.movePreviousDay', 'Move {title} to previous day', { title }),
  moveNextDay: title => t('agendaList.moveNextDay', 'Move {title} to next day', { title }),
  moving: (title, target) => t('agendaList.moving', 'Moving {title} to {target}…', { title, target }),
  movedTo: (title, target) => t('agendaList.movedTo', '{title} moved to {target}.', { title, target }),
  returned: (title, target) => t('agendaList.returned', '{title} was not moved. It is back at {target}.', { title, target }),
  eventCount: count => t('agendaList.eventCount', { one: '{count} event', other: '{count} events' }, { count }),
}))

type AgendaMove = Omit<AgendaListMoveEvent, 'waitUntil'>

export class AgendaListController extends ScheduleController<AgendaListOptions, ScheduleTimes, AgendaMove> {
  /** The content for server HTML. */
  static html(options: AgendaListOptions): string { return new AgendaListController(undefined, () => options).html() }

  private events: readonly ScheduleEvent[] = []
  private byId = new Map<string, NormalizedScheduleEvent>()

  constructor(root: HTMLElement | undefined, readOptions: () => AgendaListOptions) {
    // Two buttons on every item do what the menu does in the other schedules.
    super(root, readOptions, 'agenda-list', { menu: false })
  }

  protected prepare(): void {
    const { options } = this
    this.events = this.withPending(options.events ?? [], (events, move) => moveScheduleEvent(events, move.eventId, move))
    this.byId = new Map(normalizeScheduleEvents(this.events, { timeZone: options.timeZone }).map(item => [item.id, item]))
  }

  private get labels(): AgendaListLabels { return agendaListLabels(this.options.labels, this.options.i18n) }

  protected itemTitle(id: string) { return this.byId.get(id)?.event.title }
  protected isLocked(id: string) { return Boolean(this.byId.get(id)?.event.locked) }
  private owned(id: string) {
    const event = this.options.events?.find(event => event.id === id)
    return event && normalizeScheduleEvents([event], { timeZone: this.options.timeZone })[0]
  }
  protected placeKey(id: string) {
    const item = this.owned(id)
    return item && [item.allDay, item.startEpochMs, item.endEpochMs].join()
  }
  protected describe(id: string, target?: ScheduleTimes): string {
    const item = target ? this.byId.get(id) : this.owned(id)
    if (!item) return ''
    const { i18n, locale = i18n?.locale, timeZone } = this.options
    return describeScheduleTimes({ start: item.event.start, end: item.event.end, ...target, allDay: item.allDay }, { locale, timeZone })
  }
  protected messages() {
    const { moving, movedTo, returned } = this.labels
    // An item is never picked up here.
    return { moving, movedTo, returned, lifted: () => '', cancelled: () => '', menu: () => '' }
  }
  protected initialTarget() { return undefined }
  protected step() { return undefined }
  protected createMove(id: string, target: ScheduleTimes): AgendaMove {
    return { eventId: id, start: target.start, end: target.end, allDay: this.byId.get(id)!.allDay }
  }
  protected notify(move: AgendaMove) { return this.options.onEventMove?.(move as AgendaListMoveEvent) }

  protected clicked(target: Element): void {
    const id = target.closest<HTMLElement>('[data-event-id]')?.dataset.eventId
    const event = id === undefined ? undefined : this.byId.get(id)?.event
    if (!event) return
    const shift = target.closest<HTMLElement>('[data-shift]')?.dataset.shift
    if (shift) this.commit(event.id, shiftScheduleEvent(event, { days: shift === 'next' ? 1 : -1 }, this.options.timeZone))
    else if (target.closest('.agenda-list-item-btn')) this.options.onSelectEvent?.(event)
  }

  protected rootData() { return {} }

  protected view(): ViewNode[] {
    const { options, labels } = this
    const { timeZone } = options
    const locale = dateLocale(options.locale ?? options.i18n?.locale)
    const level = Math.max(2, Math.min(6, Math.round(options.headingLevel ?? 3)))
    const groups = groupEventsByDay(this.events, { ...options, timeZone, locale })
    if (groups.length === 0) return [h('p', { key: 'empty', class: 'agenda-list-empty' }, labels.empty)]
    // One column: from the last event of a day the arrow key goes on to the next day.
    this.linesPerRow = 1
    return [h('ol', { key: 'days', class: 'agenda-list-days' }, groups.map(group => {
      const line: string[] = []
      this.lines.push(line)
      const day = formatDayHeading(group.date, locale, { weekday: 'long', month: 'long' })
      const count = group.allDay.length + group.timed.length
      const item = (event: ScheduleEvent, time: string, allDay: boolean, notes: (string | false)[] = []) => {
        const key = `${event.id}@${group.date}`
        line.push(key)
        return this.itemNode(key, event, day, time, allDay, notes.filter(note => note !== false))
      }
      return h('li', { key: group.date, class: 'agenda-list-day', 'data-date': group.date, 'data-today': group.isToday ? 'true' : undefined },
        h('div', { class: 'agenda-list-day-header' },
          h('div', { class: 'agenda-list-day-heading', role: 'heading', 'aria-level': level },
            h('time', { class: 'agenda-list-day-date', datetime: group.date }, day),
            group.isToday && h('span', { class: 'agenda-list-today-badge' }, labels.today)),
          h('span', { class: 'agenda-list-day-count' }, labels.eventCount(count))),
        count === 0 ? h('p', { key: 'empty', class: 'agenda-list-day-empty' }, labels.emptyDay)
          : h('ol', { key: 'items', class: 'agenda-list-items' },
            group.allDay.map(event => item(event, labels.allDay, true)),
            group.timed.map(segment => item(
              segment.event,
              segment.startMinute === segment.endMinute ? segment.startLabel : `${segment.startLabel}–${segment.endLabel}`,
              false,
              [segment.continuesBefore && labels.continuesBefore, segment.continuesAfter && labels.continuesAfter],
            ))))
    }))]
  }

  private itemNode(key: string, event: ScheduleEvent, day: string, time: string, allDay: boolean, notes: string[]): ViewNode {
    const { labels, options } = this
    const meta = [event.location, event.description, ...notes].filter(Boolean)
    const open = h('button', {
      class: 'agenda-list-item-btn', type: 'button', 'data-schedule-part': 'open',
      'aria-label': [event.title, day, time, ...meta].join(', '),
    },
      h('span', { class: 'agenda-list-item-time' }, time),
      h('span', { class: 'agenda-list-item-body' },
        h('span', { class: 'agenda-list-item-title' }, event.title),
        meta.length > 0 && h('span', { class: 'agenda-list-item-meta' }, meta.join(' · '))))
    const shift = (direction: 'prev' | 'next', label: string, icon: string) => h('button', {
      class: 'agenda-list-shift-btn', type: 'button', 'aria-disabled': this.isPending(event.id) ? 'true' : undefined, 'data-shift': direction, 'data-schedule-part': direction, 'aria-label': label,
    }, icon)
    const buttons = !options.readOnly && options.onEventMove && !event.locked
      ? [shift('prev', labels.movePreviousDay(event.title), '‹'), shift('next', labels.moveNextDay(event.title), '›')]
      : []
    this.stop(key, event.id, [open, ...buttons])
    return h('li', {
      key, class: 'agenda-list-item', 'data-event-id': event.id, 'data-schedule-stop': key, 'data-color': event.color ?? (allDay ? 'secondary' : 'primary'),
      'data-all-day': allDay ? 'true' : undefined, 'data-pending': this.isPending(event.id) ? 'true' : undefined,
    }, open, buttons.length > 0 && h('div', { class: 'agenda-list-item-actions' }, buttons))
  }
}
