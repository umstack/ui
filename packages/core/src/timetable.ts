import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { observeElementSize } from './element-size.js'
import { elementAt, ScheduleController } from './schedule-controller.js'
import type { ScheduleMenuAction, ScheduleMoveAnswer } from './schedule-controller.js'
import type { SemanticColor } from './types.js'
import { h } from './view-node.js'
import type { ViewNode } from './view-node.js'

export interface TimetableDay {
  id: string
  label: string
  shortLabel?: string
}

export interface TimetablePeriod {
  id: string
  /** Lesson number, e.g. `1`, `2`, `3`. */
  number: string | number
  label?: string
  startTime?: string
  endTime?: string
}

/** Lessons can be on the odd or the even weeks of a term only. */
export type TimetableWeek = 'odd' | 'even'

export interface TimetableEntry {
  id: string
  day: string
  period: string
  /** Number of consecutive periods occupied. Defaults to 1. */
  span?: number
  title: string
  teacher?: string
  room?: string
  /** Several groups have the lesson together. */
  group?: string | readonly string[]
  /** Every week when it is left out. */
  week?: TimetableWeek
  color?: SemanticColor
  locked?: boolean
}

export interface TimetableMoveEvent extends ScheduleMoveAnswer {
  entryId: string
  fromDay: string
  fromPeriod: string
  toDay: string
  toPeriod: string
}

export interface TimetableLabels {
  periodColumn: string
  roomFilter: string
  allRooms: string
  weekFilter: string
  bothWeeks: string
  /** Names the lessons of one kind of week, on a lesson and in the filter. */
  oddWeek: string
  evenWeek: string
  today: string
  emptyCell: string
  /** A day without lessons in the list. */
  emptyDay: string
  /** The next lessons of an entry with a `span`. */
  continued: (title: string) => string
  conflict: string
  moveHandle: (title: string) => string
  moveMenu: (title: string) => string
  previousPeriod: string
  nextPeriod: string
  previousDay: string
  nextDay: string
  /** A place in the timetable, used in the messages below. */
  place: (day: string, period: string) => string
  lifted: (title: string, place: string) => string
  /** Shown on a lesson while it is being moved. */
  target: (place: string) => string
  /** The owner has not answered yet. */
  moving: (title: string, place: string) => string
  movedTo: (title: string, place: string) => string
  /** The owner refused the move. */
  returned: (title: string, place: string) => string
  cancelled: (title: string) => string
  keyboardInstructions: string
}

export interface TimetableOptions {
  days?: readonly TimetableDay[]
  periods?: readonly TimetablePeriod[]
  entries?: readonly TimetableEntry[]
  /** Controlled selected room filter (`''` = all rooms). */
  room?: string
  /** Uncontrolled initial room filter. */
  defaultRoom?: string
  onRoomChange?: (room: string) => void
  hideRoomFilter?: boolean
  /** Controlled week filter (`''` = both weeks). A lesson of every week is always shown. */
  week?: TimetableWeek | ''
  /** Uncontrolled initial week filter. */
  defaultWeek?: TimetableWeek | ''
  onWeekChange?: (week: TimetableWeek | '') => void
  /** The filter appears when an entry has a `week`. */
  hideWeekFilter?: boolean
  /** `auto` shows a list by day instead of the table where the table is too wide. Defaults to `auto`. */
  layout?: 'auto' | 'table' | 'list'
  /** The `id` of the day that is today. */
  today?: string
  /** Heading level for the days in the list (2..6). Defaults to 3. */
  headingLevel?: number
  label?: string
  readOnly?: boolean
  onSelectEntry?: (entry: TimetableEntry) => void
  /** Update `entries` to accept the move, or leave them as they are to refuse it. Return a promise to answer later. */
  onEntryMove?: (move: TimetableMoveEvent) => unknown
  labels?: Partial<TimetableLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

const timetableLabels = /* @__PURE__ */ labelTable<TimetableLabels>(({ t }) => ({
  periodColumn: t('timetable.periodColumn', 'Lesson'),
  roomFilter: t('timetable.roomFilter', 'Filter by room'),
  allRooms: t('timetable.allRooms', 'All rooms'),
  weekFilter: t('timetable.weekFilter', 'Filter by week'),
  bothWeeks: t('timetable.bothWeeks', 'Both weeks'),
  oddWeek: t('timetable.oddWeek', 'Odd weeks'),
  evenWeek: t('timetable.evenWeek', 'Even weeks'),
  today: t('timetable.today', 'Today'),
  emptyCell: t('timetable.emptyCell', 'Free slot'),
  emptyDay: t('timetable.emptyDay', 'No lessons on this day.'),
  continued: title => t('timetable.continued', '{title} (continued)', { title }),
  conflict: t('timetable.conflict', 'Room conflict'),
  moveHandle: title => t('timetable.moveHandle', 'Move {title}', { title }),
  moveMenu: title => t('timetable.moveMenu', 'Move {title} to…', { title }),
  previousPeriod: t('timetable.previousPeriod', 'Move to previous lesson'),
  nextPeriod: t('timetable.nextPeriod', 'Move to next lesson'),
  previousDay: t('timetable.previousDay', 'Move to previous day'),
  nextDay: t('timetable.nextDay', 'Move to next day'),
  place: (day, period) => t('timetable.place', '{day}, lesson {period}', { day, period }),
  lifted: (title, place) => t('timetable.lifted', 'Picked up {title}: {place}. Use arrow keys, Enter to drop, Escape to cancel.', { title, place }),
  target: place => t('timetable.target', 'New place: {place}', { place }),
  moving: (title, place) => t('timetable.moving', 'Moving {title} to {place}…', { title, place }),
  movedTo: (title, place) => t('timetable.movedTo', '{title} moved to {place}.', { title, place }),
  returned: (title, place) => t('timetable.returned', '{title} was not moved. It is back at {place}.', { title, place }),
  cancelled: title => t('timetable.cancelled', 'Move cancelled for {title}.', { title }),
  keyboardInstructions: t('timetable.keyboardInstructions', 'Press Space or Enter to pick up, arrow keys to choose a day and lesson, Space or Enter to drop, Escape to cancel.'),
}))

/** Pure helper for controlled owners accepting a timetable move. */
export function moveTimetableEntry(
  entries: readonly TimetableEntry[],
  move: Pick<TimetableMoveEvent, 'entryId' | 'toDay' | 'toPeriod'>,
): TimetableEntry[] {
  return entries.map(entry =>
    entry.id === move.entryId
      ? { ...entry, day: move.toDay, period: move.toPeriod }
      : entry,
  )
}

type TimetableMove = Omit<TimetableMoveEvent, 'waitUntil'>
interface Place { day: string; period: string }

/** Below this width, in pixels, a week of lessons does not fit next to each other. */
const tableWidth = 640

export class TimetableController extends ScheduleController<TimetableOptions, Place, TimetableMove> {
  /** The content for server HTML. */
  static html(options: TimetableOptions): string { return new TimetableController(undefined, () => options).html() }

  private internalRoom: string
  private internalWeek: TimetableWeek | ''
  private entries: readonly TimetableEntry[] = []
  private byId = new Map<string, TimetableEntry>()
  private dayIndex = new Map<string, number>()
  private periodIndex = new Map<string, number>()
  private narrow = false

  constructor(root: HTMLElement | undefined, readOptions: () => TimetableOptions) {
    super(root, readOptions, 'timetable')
    this.internalRoom = this.options.room ?? this.options.defaultRoom ?? ''
    this.internalWeek = this.options.week ?? this.options.defaultWeek ?? ''
  }

  protected override connected(signal: AbortSignal): void {
    const root = this.root!
    const measure = (width: number) => {
      // No width means no layout, as in a hidden tab. The table stays until there is one.
      const narrow = width > 0 && width < tableWidth
      if (narrow === this.narrow) return
      this.narrow = narrow
      this.render()
    }
    this.narrow = false
    const { width } = root.getBoundingClientRect()
    this.narrow = width > 0 && width < tableWidth
    signal.addEventListener('abort', observeElementSize(root, size => measure(size.width)))
    root.addEventListener('change', event => {
      const select = event.target
      if (!(select instanceof HTMLSelectElement)) return
      if (select.matches('.timetable-room-select')) {
        if (this.options.room === undefined) this.internalRoom = select.value
        this.options.onRoomChange?.(select.value)
      } else if (select.matches('.timetable-week-select')) {
        const week = select.value as TimetableWeek | ''
        if (this.options.week === undefined) this.internalWeek = week
        this.options.onWeekChange?.(week)
      } else return
      this.render()
    }, { signal })
  }

  protected prepare(): void {
    const { options } = this
    if (options.room !== undefined) this.internalRoom = options.room
    if (options.week !== undefined) this.internalWeek = options.week
    this.dayIndex = new Map(this.days.map(({ id }, index) => [id, index]))
    this.periodIndex = new Map(this.periods.map(({ id }, index) => [id, index]))
    this.entries = this.withPending(options.entries ?? [], moveTimetableEntry)
    this.byId = new Map(this.entries.map(entry => [entry.id, entry]))
  }

  private get labels(): TimetableLabels { return timetableLabels(this.options.labels, this.options.i18n) }
  private get days() { return this.options.days ?? [] }
  private get periods() { return this.options.periods ?? [] }
  private entry(id: string) { return this.byId.get(id) }
  /** Never longer than a day, whatever the data says. */
  private span({ span }: TimetableEntry) { return Math.max(1, Math.min(this.periods.length, Math.floor(Number(span) || 1))) }

  protected itemTitle(id: string) { return this.entry(id)?.title }
  protected isLocked(id: string) { return Boolean(this.entry(id)?.locked) }
  protected placeKey(id: string) {
    const entry = this.options.entries?.find(entry => entry.id === id)
    return entry && JSON.stringify([entry.day, entry.period])
  }
  protected describe(id: string, target?: Place): string {
    const place = target ?? this.options.entries?.find(entry => entry.id === id)
    if (!place) return ''
    const day = this.days.find(day => day.id === place.day)
    const period = this.periods.find(period => period.id === place.period)
    return this.labels.place(day?.label ?? place.day, String(period?.number ?? place.period))
  }
  protected messages() {
    const { lifted, moving, movedTo, returned, cancelled, moveMenu: menu } = this.labels
    return { lifted, moving, movedTo, returned, cancelled, menu }
  }
  protected initialTarget(id: string): Place | undefined {
    const entry = this.entry(id)
    return entry && { day: entry.day, period: entry.period }
  }

  /** The place `days` and `periods` further, if the whole entry fits there. */
  private shifted(id: string, from: Place, days: number, periods: number): Place | undefined {
    const entry = this.entry(id)
    const day = this.days[(this.dayIndex.get(from.day) ?? 0) + days]
    const at = (this.periodIndex.get(from.period) ?? 0) + periods
    const period = this.periods[at]
    if (!entry || !day || !period || (periods > 0 && at + this.span(entry) > this.periods.length)) return undefined
    return { day: day.id, period: period.id }
  }

  protected step(id: string, target: Place, { inline, block }: { inline: number; block: number }) { return this.shifted(id, target, inline, block) }

  protected createMove(id: string, target: Place): TimetableMove | undefined {
    const entry = this.entry(id)
    if (!entry || (entry.day === target.day && entry.period === target.period)) return undefined
    return { entryId: id, fromDay: entry.day, fromPeriod: entry.period, toDay: target.day, toPeriod: target.period }
  }
  protected notify(move: TimetableMove) { return this.options.onEntryMove?.(move as TimetableMoveEvent) }

  private actions(id: string): (ScheduleMenuAction & { target: Place })[] {
    const { labels } = this
    const entry = this.entry(id)
    if (!entry) return []
    return ([
      ['prev-period', labels.previousPeriod, 0, -1],
      ['next-period', labels.nextPeriod, 0, 1],
      ['prev-day', labels.previousDay, -1, 0],
      ['next-day', labels.nextDay, 1, 0],
    ] as const).flatMap(([key, label, days, periods]) => {
      const target = this.shifted(id, entry, days, periods)
      return target ? [{ key, label, target }] : []
    })
  }
  protected override menuActions(id: string): ScheduleMenuAction[] { return this.actions(id) }
  protected override chooseAction(id: string, action: string) { return this.actions(id).find(({ key }) => key === action)?.target }

  protected override pointerTarget(id: string, _origin: unknown, x: number, y: number): Place | undefined {
    const cell = elementAt(this.root!.querySelectorAll<HTMLElement>('[data-cell-day][data-cell-period]'), x, y)
    const entry = this.entry(id)
    if (!cell || !entry) return undefined
    // An entry of several lessons moves up when it would not end in time.
    const at = Math.max(0, Math.min(this.periodIndex.get(cell.dataset.cellPeriod!)!, this.periods.length - this.span(entry)))
    return { day: cell.dataset.cellDay!, period: this.periods[at]!.id }
  }

  protected clicked(target: Element): void {
    const id = target.closest('.timetable-entry-btn')?.closest<HTMLElement>('[data-entry-id]')?.dataset.entryId
    const entry = id === undefined ? undefined : this.entry(id)
    if (entry) this.options.onSelectEntry?.(entry)
  }

  private get list() { return this.options.layout === 'list' || (this.options.layout !== 'table' && this.narrow) }
  protected rootData() { return { 'data-layout': this.list ? 'list' : 'table' } }

  /** Lessons that need one room at the same time. A lesson that several groups have together needs it once. */
  private conflicts(): Set<string> {
    const occupied = new Map<string, TimetableEntry[]>()
    const conflicted = new Set<string>()
    for (const entry of this.entries) {
      const start = this.periodIndex.get(entry.period)
      if (!entry.room || start === undefined) continue
      for (let period = start; period < start + this.span(entry); period++) {
        const key = JSON.stringify([entry.day, period, entry.room])
        const others = occupied.get(key) ?? []
        for (const other of others) {
          if (entry.week && other.week && entry.week !== other.week) continue
          if (entry.title === other.title && entry.teacher === other.teacher) continue
          conflicted.add(entry.id)
          conflicted.add(other.id)
        }
        others.push(entry)
        occupied.set(key, others)
      }
    }
    return conflicted
  }

  protected view(): ViewNode[] {
    const { labels, options, days, periods, entries } = this
    const rooms = [...new Set(entries.flatMap(({ room }) => room ? [room] : []))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    const room = rooms.includes(this.internalRoom) ? this.internalRoom : ''
    const weeks = entries.some(({ week }) => week)
    const week = weeks ? this.internalWeek : ''
    const conflicts = this.conflicts()

    // Every period of a day: the lessons that start in it, and the ones that go on from an earlier one.
    const cells = new Map<string, { starts: TimetableEntry[]; continued: TimetableEntry[] }>()
    const cell = (day: string, period: number) => {
      const key = JSON.stringify([day, period])
      let found = cells.get(key)
      if (!found) cells.set(key, found = { starts: [], continued: [] })
      return found
    }
    for (const entry of entries) {
      const start = this.periodIndex.get(entry.period)
      if (start === undefined || (room && entry.room !== room) || (week && entry.week && entry.week !== week)) continue
      cell(entry.day, start).starts.push(entry)
      for (let period = start + 1; period < Math.min(periods.length, start + this.span(entry)); period++) cell(entry.day, period).continued.push(entry)
    }
    this.lines = days.map(day => periods.flatMap((_, index) => cell(day.id, index).starts.map(({ id }) => id)))

    const filter = (name: string, label: string, value: string, choices: [string, string][]) =>
      h('label', { key: name, class: 'timetable-filter-label' },
        h('span', { class: 'timetable-filter-text' }, label),
        h('select', { class: `timetable-select timetable-${name}-select`, 'aria-label': label, value }, choices.map(([value, text]) => h('option', { key: value, value }, text))))
    const filters = [
      !options.hideRoomFilter && rooms.length > 0 && filter('room', labels.roomFilter, room, [['', labels.allRooms], ...rooms.map((room): [string, string] => [room, room])]),
      !options.hideWeekFilter && weeks && filter('week', labels.weekFilter, week, [['', labels.bothWeeks], ['odd', labels.oddWeek], ['even', labels.evenWeek]]),
    ]
    const content = (day: TimetableDay, period: number): ViewNode => {
      const { starts, continued } = cell(day.id, period)
      if (!starts.length && !continued.length) return h('span', { key: 'empty', class: 'timetable-empty' }, labels.emptyCell)
      return h('div', { key: 'entries', class: 'timetable-cell-entries' },
        continued.map(entry => h('p', { key: `+${entry.id}`, class: 'timetable-continued', 'data-color': entry.color ?? 'primary' }, labels.continued(entry.title))),
        starts.map(entry => this.entryNode(entry, day, periods[period]!, conflicts.has(entry.id))))
    }
    const place = (day: TimetableDay, period: TimetablePeriod) => ({
      'data-cell-day': day.id,
      'data-cell-period': period.id,
      'data-drop-over': this.drag?.target?.day === day.id && this.drag.target.period === period.id ? 'true' : undefined,
    })
    const today = (day: TimetableDay) => day.id === options.today && h('span', { class: 'timetable-today' }, ` ${labels.today}`)
    return [
      filters.some(Boolean) && h('div', { key: 'toolbar', class: 'timetable-toolbar' }, filters),
      this.list ? this.listView(content, place, today, cell) : h('div', { key: 'table', class: 'timetable-scroll' },
        h('table', { class: 'timetable-table', 'aria-label': options.label, style: `--timetable-days: ${days.length};` },
          h('thead', {}, h('tr', {},
            h('th', { class: 'timetable-corner', scope: 'col' }, labels.periodColumn),
            days.map(day => h('th', { key: day.id, class: 'timetable-day-header', scope: 'col', 'data-day-id': day.id, 'data-today': day.id === options.today ? 'true' : undefined }, day.label, today(day))))),
          h('tbody', {}, periods.map((period, index) => h('tr', { key: period.id },
            h('th', { class: 'timetable-period-header', scope: 'row' }, this.periodHead(period)),
            days.map(day => h('td', { key: day.id, class: 'timetable-cell', ...place(day, period) }, content(day, index)))))))),
    ].filter(node => node !== false)
  }

  private periodHead(period: TimetablePeriod): ViewNode[] {
    const time = [period.startTime, period.endTime].filter(Boolean).join('–') || period.label
    return [
      h('span', { class: 'timetable-period-number' }, String(period.number)),
      ...time ? [h('span', { class: 'timetable-period-time' }, time)] : [],
    ]
  }

  /** A day under a day, with the free lessons between the first and the last one. */
  private listView(
    content: (day: TimetableDay, period: number) => ViewNode,
    place: (day: TimetableDay, period: TimetablePeriod) => Record<string, string | undefined>,
    today: (day: TimetableDay) => ViewNode | false,
    cell: (day: string, period: number) => { starts: unknown[]; continued: unknown[] },
  ): ViewNode {
    const { labels, options, periods } = this
    this.linesPerRow = 1
    const level = Math.max(2, Math.min(6, Math.round(options.headingLevel ?? 3)))
    return h('ol', { key: 'list', class: 'timetable-days', 'aria-label': options.label }, this.days.map(day => {
      const taken = periods.map((_, index) => index).filter(index => cell(day.id, index).starts.length + cell(day.id, index).continued.length)
      const [first = 0] = taken
      return h('li', { key: day.id, class: 'timetable-day', 'data-day-id': day.id, 'data-today': day.id === options.today ? 'true' : undefined },
        h('div', { class: 'timetable-day-heading', role: 'heading', 'aria-level': level }, day.label, today(day)),
        taken.length === 0 ? h('p', { key: 'empty', class: 'timetable-empty' }, labels.emptyDay)
          : h('ol', { key: 'lessons', class: 'timetable-lessons' }, periods.slice(first, taken.at(-1)! + 1).map((period, index) =>
            h('li', { key: period.id, class: 'timetable-lesson', ...place(day, period) },
              h('div', { class: 'timetable-lesson-period' }, this.periodHead(period)),
              content(day, first + index)))))
    }))
  }

  private entryNode(entry: TimetableEntry, day: TimetableDay, period: TimetablePeriod, conflict: boolean): ViewNode {
    const { labels, options } = this
    const drag = this.drag?.id === entry.id ? this.drag : undefined
    const groups = typeof entry.group === 'string' ? entry.group : entry.group?.join(', ')
    const week = entry.week && (entry.week === 'odd' ? labels.oddWeek : labels.evenWeek)
    const last = this.periods[Math.min(this.periods.length, this.periodIndex.get(period.id)! + this.span(entry)) - 1]
    const time = [period.startTime, (last ?? period).endTime].filter(Boolean).join('–')
    const meta = [entry.room, entry.teacher, groups, week].filter(Boolean)
    const open = h('button', {
      class: 'timetable-entry-btn', type: 'button', 'data-schedule-part': 'open',
      'aria-label': [entry.title, labels.place(day.label, String(period.number)), time, ...meta, conflict && labels.conflict].filter(Boolean).join(', '),
    },
      h('span', { class: 'timetable-entry-title' }, entry.title),
      meta.length > 0 && h('span', { class: 'timetable-entry-meta' }, meta.join(' · ')),
      conflict && h('span', { class: 'timetable-conflict-badge' }, labels.conflict),
      drag?.target && h('span', { class: 'timetable-entry-target' }, labels.target(this.describe(entry.id, drag.target))))
    const buttons = options.readOnly ? [] : this.controls(entry.id, '↕', {
      handle: labels.moveHandle(entry.title), menu: labels.moveMenu(entry.title), instructions: labels.keyboardInstructions,
    }, { handle: 'data-timetable-handle', menu: 'data-timetable-menu-trigger', className: 'timetable-control', prefix: 'timetable' })
    this.stop(entry.id, entry.id, [open, ...buttons])
    return h('article', {
      key: entry.id, class: 'timetable-entry', 'data-entry-id': entry.id, 'data-schedule-stop': entry.id, 'data-color': entry.color ?? 'primary',
      'data-span': this.span(entry) > 1 ? this.span(entry) : undefined, 'data-week': entry.week, 'data-conflict': conflict ? 'true' : undefined,
      'data-lifted': drag ? 'true' : undefined, 'data-pending': this.isPending(entry.id) ? 'true' : undefined,
    }, open, buttons.length > 0 && h('div', { class: 'timetable-entry-controls' }, buttons))
  }
}
