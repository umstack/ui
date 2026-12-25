import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { DateFormatter } from '@internationalized/date'
import type { DayOfWeek } from '@internationalized/date'
import { dateLocale } from './date.js'
import { isRtl } from './direction.js'
import {
  buildWeekDays,
  createTimeAxis,
  describeNormalizedTimes,
  diffDaysIso,
  formatDayHeading,
  formatTimeInZone,
  getDayBounds,
  layoutNormalizedResources,
  moveScheduleEvent,
  normalizeScheduleEvents,
  parseCalendarDateSafe,
  resolveTimeZone,
  shiftScheduleEvent,
  todayIsoDate,
} from './event-layout.js'
import type { DayBounds, NormalizedScheduleEvent, ResourceLaneItem, ScheduleEvent, ScheduleTimes, TimeAxis } from './event-layout.js'
import { elementAt, ScheduleController } from './schedule-controller.js'
import type { ScheduleMenuAction, ScheduleMoveAnswer } from './schedule-controller.js'
import { h } from './view-node.js'
import type { ViewNode } from './view-node.js'

export type ResourcePlannerView = 'day' | 'week'

export interface PlannerResource {
  id: string
  name: string
  group?: string
  subtitle?: string
  capacity?: number
  /** Takes no bookings. Its row says so. */
  disabled?: boolean
}

export interface ResourceAllocation extends ScheduleEvent {
  resourceId: string
}

export interface ResourceAllocationMoveEvent extends ScheduleMoveAnswer {
  allocationId: string
  fromResourceId: string
  toResourceId: string
  start: string
  end?: string
}

export interface ResourcePlannerLabels {
  resourceColumn: string
  previous: string
  next: string
  today: string
  viewGroup: string
  day: string
  week: string
  groupFilter: string
  allGroups: string
  empty: string
  conflict: string
  /** A resource that is `disabled`. */
  unavailable: string
  allDay: string
  /** The second of two equal hours on the day the clocks go back. */
  repeatedHour: (time: string) => string
  capacity: (count: number) => string
  moveHandle: (title: string) => string
  moveMenu: (title: string) => string
  shiftEarlier: string
  shiftLater: string
  moveToResource: (name: string) => string
  /** A place in the planner, used in the messages below. */
  place: (resource: string, time: string) => string
  lifted: (title: string, place: string) => string
  /** Shown on a booking while it is being moved. */
  target: (place: string) => string
  /** The owner has not answered yet. */
  moving: (title: string, place: string) => string
  movedTo: (title: string, place: string) => string
  /** The owner refused the move. */
  returned: (title: string, place: string) => string
  cancelled: (title: string) => string
  keyboardInstructions: string
}

export interface ResourcePlannerOptions {
  resources?: readonly PlannerResource[]
  allocations?: readonly ResourceAllocation[]
  /** Controlled view (`'day' | 'week'`). */
  view?: ResourcePlannerView
  /** Uncontrolled initial view. Defaults to `'day'`. */
  defaultView?: ResourcePlannerView
  onViewChange?: (view: ResourcePlannerView) => void
  /** Controlled anchor ISO date (`YYYY-MM-DD`). */
  date?: string
  /** Uncontrolled initial anchor ISO date. */
  defaultDate?: string
  onDateChange?: (date: string) => void
  /** Controlled group filter (`''` = all groups). */
  group?: string
  defaultGroup?: string
  onGroupChange?: (group: string) => void
  today?: string
  locale?: string
  timeZone?: string
  firstDayOfWeek?: DayOfWeek
  /** First visible hour in day view. Earlier hours appear when a booking needs them. Defaults to 8. */
  startHour?: number
  /** Hour after the last visible one. Later hours appear when a booking needs them. Defaults to 18. */
  endHour?: number
  /** Step minutes when shifting in day view. Defaults to 30. */
  stepMinutes?: number
  label?: string
  readOnly?: boolean
  onSelectAllocation?: (allocation: ResourceAllocation) => void
  /** Update `allocations` to accept the move, or leave them as they are to refuse it. Return a promise to answer later. */
  onAllocationMove?: (move: ResourceAllocationMoveEvent) => unknown
  labels?: Partial<ResourcePlannerLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

const resourcePlannerLabels = /* @__PURE__ */ labelTable<ResourcePlannerLabels>(({ t }) => ({
  resourceColumn: t('resourcePlanner.resourceColumn', 'Resource'),
  previous: t('resourcePlanner.previous', 'Previous period'),
  next: t('resourcePlanner.next', 'Next period'),
  today: t('resourcePlanner.today', 'Today'),
  viewGroup: t('resourcePlanner.viewGroup', 'Planner view'),
  day: t('resourcePlanner.day', 'Day'),
  week: t('resourcePlanner.week', 'Week'),
  groupFilter: t('resourcePlanner.groupFilter', 'Filter by group'),
  allGroups: t('resourcePlanner.allGroups', 'All groups'),
  empty: t('resourcePlanner.empty', 'No resources configured.'),
  conflict: t('resourcePlanner.conflict', 'Double-booked'),
  unavailable: t('resourcePlanner.unavailable', 'Unavailable'),
  allDay: t('resourcePlanner.allDay', 'All day'),
  repeatedHour: time => t('resourcePlanner.repeatedHour', '{time} (again)', { time }),
  capacity: count => t('resourcePlanner.capacity', 'Capacity {count}', { count }),
  moveHandle: title => t('resourcePlanner.moveHandle', 'Move {title}', { title }),
  moveMenu: title => t('resourcePlanner.moveMenu', 'Reassign {title}', { title }),
  shiftEarlier: t('resourcePlanner.shiftEarlier', 'Shift earlier'),
  shiftLater: t('resourcePlanner.shiftLater', 'Shift later'),
  moveToResource: name => t('resourcePlanner.moveToResource', 'Assign to {name}', { name }),
  place: (resource, time) => t('resourcePlanner.place', '{resource}, {time}', { resource, time }),
  lifted: (title, place) => t('resourcePlanner.lifted', 'Picked up {title}: {place}. Use arrow keys, Enter to drop, Escape to cancel.', { title, place }),
  target: place => t('resourcePlanner.target', 'New place: {place}', { place }),
  moving: (title, place) => t('resourcePlanner.moving', 'Moving {title} to {place}…', { title, place }),
  movedTo: (title, place) => t('resourcePlanner.movedTo', '{title} moved to {place}.', { title, place }),
  returned: (title, place) => t('resourcePlanner.returned', '{title} was not moved. It is back at {place}.', { title, place }),
  cancelled: title => t('resourcePlanner.cancelled', 'Move cancelled for {title}.', { title }),
  keyboardInstructions: t('resourcePlanner.keyboardInstructions', 'Press Space or Enter to pick up, Up/Down to change resource, Left/Right to shift time, Space or Enter to drop, Escape to cancel.'),
}))

/** Pure helper for controlled owners applying a resource allocation move. */
export function moveResourceAllocation(
  allocations: readonly ResourceAllocation[],
  move: Pick<ResourceAllocationMoveEvent, 'allocationId' | 'toResourceId' | 'start' | 'end'>,
): ResourceAllocation[] {
  return moveScheduleEvent(allocations, move.allocationId, {
    resourceId: move.toResourceId,
    start: move.start,
    end: move.end,
  })
}

type PlannerMove = Omit<ResourceAllocationMoveEvent, 'waitUntil'>
interface Place extends ScheduleTimes { resourceId: string }

/** A booking in the day view is drawn at least this long, which is the width of one hour. */
const shortestBooking = 60
const laneHeight = 2.75

export class ResourcePlannerController extends ScheduleController<ResourcePlannerOptions, Place, PlannerMove> {
  /** The content for server HTML. */
  static html(options: ResourcePlannerOptions): string { return new ResourcePlannerController(undefined, () => options).html() }

  private internalView: ResourcePlannerView
  private internalDate: string
  private internalGroup: string
  private normalized: NormalizedScheduleEvent[] = []
  private byId = new Map<string, NormalizedScheduleEvent>()
  private resources: readonly PlannerResource[] = []
  private days: string[] = []
  private axis: TimeAxis | undefined

  constructor(root: HTMLElement | undefined, readOptions: () => ResourcePlannerOptions) {
    super(root, readOptions, 'planner')
    const { options } = this
    this.internalView = options.view ?? options.defaultView ?? 'day'
    this.internalDate = options.date ?? options.defaultDate ?? options.today ?? todayIsoDate(options.timeZone)
    this.internalGroup = options.group ?? options.defaultGroup ?? ''
  }

  protected override connected(signal: AbortSignal): void {
    this.root!.addEventListener('change', event => {
      const select = event.target
      if (!(select instanceof HTMLSelectElement) || !select.matches('.planner-group-select')) return
      if (this.options.group === undefined) this.internalGroup = select.value
      this.options.onGroupChange?.(select.value)
      this.render()
    }, { signal })
  }

  protected prepare(): void {
    const { options } = this
    if (options.view !== undefined) this.internalView = options.view
    if (parseCalendarDateSafe(options.date)) this.internalDate = options.date!
    if (options.group !== undefined) this.internalGroup = options.group
    const allocations = this.withPending(options.allocations ?? [], moveResourceAllocation)
    this.normalized = normalizeScheduleEvents(allocations, { timeZone: options.timeZone })
    this.byId = new Map(this.normalized.map(item => [item.id, item]))
  }

  private get labels(): ResourcePlannerLabels { return resourcePlannerLabels(this.options.labels, this.options.i18n) }
  private get today() { return this.options.today ?? todayIsoDate(this.options.timeZone) }
  private get stepMinutes() { return Math.max(5, this.options.stepMinutes ?? 30) }
  private get groups() { return [...new Set((this.options.resources ?? []).flatMap(({ group }) => group ? [group] : []))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) }
  private allocation(id: string) { return this.byId.get(id)?.event as ResourceAllocation | undefined }

  private setView(next: ResourcePlannerView): void {
    if (next === this.internalView) return
    if (this.options.view === undefined) this.internalView = next
    this.options.onViewChange?.(next)
    this.render()
  }
  private setDate(next: string): void {
    if (next === this.internalDate) return
    if (this.options.date === undefined) this.internalDate = next
    this.options.onDateChange?.(next)
    this.render()
  }

  protected itemTitle(id: string) { return this.byId.get(id)?.event.title }
  protected isLocked(id: string) { return Boolean(this.byId.get(id)?.event.locked) }
  private owned(id: string) {
    const allocation = this.options.allocations?.find(allocation => allocation.id === id)
    return allocation && normalizeScheduleEvents([allocation], { timeZone: this.options.timeZone })[0]
  }
  protected placeKey(id: string) {
    const item = this.owned(id)
    return item && JSON.stringify([item.event.resourceId, item.allDay, item.startEpochMs, item.endEpochMs])
  }
  private resourceName(id: string | undefined) { return this.options.resources?.find(resource => resource.id === id)?.name ?? id ?? '' }
  private times(item: NormalizedScheduleEvent, target?: ScheduleTimes): string {
    const { i18n, locale = i18n?.locale, timeZone } = this.options
    const shown = target ? normalizeScheduleEvents([{ ...item.event, start: target.start, end: target.end }], { timeZone })[0] ?? item : item
    return describeNormalizedTimes(shown, { locale, allDayLabel: this.labels.allDay })
  }
  protected describe(id: string, target?: Place): string {
    const item = target ? this.byId.get(id) : this.owned(id)
    return item ? this.labels.place(this.resourceName(target?.resourceId ?? item.event.resourceId), this.times(item, target)) : ''
  }
  protected messages() {
    const { lifted, moving, movedTo, returned, cancelled, moveMenu: menu } = this.labels
    return { lifted, moving, movedTo, returned, cancelled, menu }
  }
  protected initialTarget(id: string): Place | undefined {
    const allocation = this.allocation(id)
    return allocation && { resourceId: allocation.resourceId, start: allocation.start, end: allocation.end }
  }

  /** Days in the week view and for whole-day bookings, minutes in the day view. */
  private shifted(id: string, from: Place, steps: number): Place | undefined {
    const allocation = this.allocation(id)
    if (!allocation) return undefined
    const byDay = this.internalView === 'week' || this.byId.get(id)!.allDay
    const { start, end } = shiftScheduleEvent({ ...allocation, start: from.start, end: from.end }, byDay ? { days: steps } : { minutes: steps * this.stepMinutes }, this.options.timeZone)
    return { resourceId: from.resourceId, start, end }
  }

  protected step(id: string, target: Place, { inline, block }: { inline: number; block: number }): Place | undefined {
    if (inline) return this.shifted(id, target, inline)
    let at = this.resources.findIndex(({ id }) => id === target.resourceId) + block
    while (this.resources[at]?.disabled) at += block
    const resource = this.resources[at]
    return resource && { ...target, resourceId: resource.id }
  }

  protected createMove(id: string, target: Place): PlannerMove | undefined {
    const allocation = this.allocation(id)
    if (!allocation || (allocation.resourceId === target.resourceId && allocation.start === target.start && allocation.end === target.end)) return undefined
    return { allocationId: id, fromResourceId: allocation.resourceId, toResourceId: target.resourceId, start: target.start, end: target.end }
  }
  protected notify(move: PlannerMove) { return this.options.onAllocationMove?.(move as ResourceAllocationMoveEvent) }

  protected override menuActions(id: string): ScheduleMenuAction[] {
    const { labels } = this
    const current = this.allocation(id)?.resourceId
    return [
      { key: 'earlier', label: labels.shiftEarlier },
      { key: 'later', label: labels.shiftLater },
      ...(this.options.resources ?? []).filter(resource => resource.id !== current && !resource.disabled)
        .map(({ id, name }) => ({ key: `resource-${id}`, label: labels.moveToResource(name) })),
    ]
  }
  protected override chooseAction(id: string, action: string): Place | undefined {
    const from = this.initialTarget(id)!
    if (action === 'earlier' || action === 'later') return this.shifted(id, from, action === 'later' ? 1 : -1)
    return { ...from, resourceId: action.slice('resource-'.length) }
  }

  /** Columns from the start of the row to the pointer. */
  private column(x: number): number {
    const track = this.root!.querySelector('.planner-slots-head')
    if (!track) return 0
    const { left, right, width } = track.getBoundingClientRect()
    const columns = this.internalView === 'week' ? this.days.length : this.axis!.rows.length
    return (isRtl(this.root!) ? right - x : x - left) / Math.max(1, width) * columns
  }
  protected override pointerOrigin(_id: string, _key: string, event: PointerEvent) { return this.column(event.clientX) }
  protected override pointerTarget(id: string, origin: unknown, x: number, y: number): Place | undefined {
    const allocation = this.allocation(id)
    const row = elementAt(this.root!.querySelectorAll<HTMLElement>('[data-resource-row]'), x, y)?.dataset.resourceRow
    const resource = this.resources.find(({ id }) => id === row)
    if (!allocation || !resource || (resource.disabled && resource.id !== allocation.resourceId)) return undefined
    const from = origin as number
    const to = this.column(x)
    const week = this.internalView === 'week'
    const days = week ? Math.floor(to) - Math.floor(from) : 0
    const minutes = week || this.byId.get(id)!.allDay ? 0
      : Math.round((this.axis!.clockMinutes(to) - this.axis!.clockMinutes(from)) / this.stepMinutes) * this.stepMinutes
    return { resourceId: resource.id, ...shiftScheduleEvent(allocation, { days, minutes, clock: true }, this.options.timeZone) }
  }

  protected clicked(target: Element): void {
    const nav = target.closest<HTMLElement>('[data-nav]')?.dataset.nav
    const current = parseCalendarDateSafe(this.internalDate)
    if (nav === 'today') this.setDate(this.today)
    else if (nav && current) this.setDate(current.add({ days: (nav === 'next' ? 1 : -1) * (this.internalView === 'week' ? 7 : 1) }).toString())
    const view = target.closest<HTMLElement>('[data-view-mode]')?.dataset.viewMode
    if (view) this.setView(view as ResourcePlannerView)
    const id = target.closest('.planner-allocation-btn')?.closest<HTMLElement>('[data-allocation-id]')?.dataset.allocationId
    const allocation = id === undefined ? undefined : this.allocation(id)
    if (allocation) this.options.onSelectAllocation?.(allocation)
  }

  protected rootData() { return { 'data-view': this.internalView } }

  protected view(): ViewNode[] {
    const { labels, options, internalView: view, today } = this
    const locale = dateLocale(options.locale ?? options.i18n?.locale)
    const week = view === 'week'
    const anchor = parseCalendarDateSafe(this.internalDate)?.toString() ?? today
    const days = this.days = week ? buildWeekDays(anchor, { locale, firstDayOfWeek: options.firstDayOfWeek }) : [anchor]
    const { groups } = this
    const group = groups.includes(this.internalGroup) ? this.internalGroup : ''
    const resources = this.resources = (options.resources ?? []).filter(resource => !group || resource.group === group)

    const nav = (action: string, text: string, label?: string) =>
      h('button', { class: `planner-nav-btn${label ? '' : ' planner-today-btn'}`, type: 'button', 'data-nav': action, 'aria-label': label }, text)
    const at = (day: string) => parseCalendarDateSafe(day)!.toDate('UTC')
    const title = week
      ? new DateFormatter(locale, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatRange(at(days[0]!), at(days[6]!))
      : new DateFormatter(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(at(anchor)) + (anchor === today ? ` · ${labels.today}` : '')
    const toolbar = h('div', { key: 'toolbar', class: 'planner-toolbar' },
      h('div', { class: 'planner-nav' }, nav('prev', '‹', labels.previous), nav('today', labels.today), nav('next', '›', labels.next)),
      h('h2', { class: 'planner-title', 'aria-live': 'polite' }, title),
      h('div', { class: 'planner-controls' },
        groups.length > 0 && h('label', { key: 'group', class: 'planner-filter-label' },
          h('span', { class: 'planner-filter-text' }, labels.groupFilter),
          h('select', { class: 'planner-group-select', 'aria-label': labels.groupFilter, value: group },
            ['', ...groups].map(name => h('option', { key: name, value: name }, name || labels.allGroups)))),
        h('div', { key: 'views', class: 'planner-views', role: 'group', 'aria-label': labels.viewGroup }, (['day', 'week'] as const).map(mode =>
          h('button', { class: 'planner-view-btn', type: 'button', 'data-view-mode': mode, 'aria-pressed': String(view === mode) }, labels[mode])))))
    if (resources.length === 0) return [toolbar, h('p', { key: 'empty', class: 'planner-empty' }, labels.empty)]

    // The dragged booking at its new place, only to be drawn.
    const target = this.drag?.target
    const dragged = target && this.byId.get(this.drag!.id)
    const preview = dragged && normalizeScheduleEvents([{ ...dragged.event, start: target.start, end: target.end }], { timeZone: options.timeZone })[0]

    const columns = week
      ? days.map(day => ({ key: day, today: day === today, label: formatDayHeading(day, locale) }))
      : this.hours(anchor, locale).rows.map(row => ({ key: row.key, today: false, label: row.repeated ? labels.repeatedHour(row.label) : row.label }))
    const bounds = getDayBounds(days[0]!, options.timeZone)
    const place = (item: NormalizedScheduleEvent) => this.position(item, bounds, columns.length)
    const layout = layoutNormalizedResources(this.normalized, days[0]!, days.at(-1)!, {
      timeZone: options.timeZone,
      ...week ? { wholeDays: true } : { startHour: this.axis!.rows[0]?.hour, endHour: (this.axis!.rows.at(-1)?.hour ?? 23) + 1, minVisualMinutes: shortestBooking },
    })

    this.lineAxis = 'inline'
    return [
      toolbar,
      h('div', { key: 'planner', class: 'planner-scroll' },
        h('div', { class: 'planner-grid', style: `--planner-columns: ${columns.length};` },
          h('div', { class: 'planner-header' },
            h('div', { class: 'planner-resource-head' }, labels.resourceColumn),
            h('div', { class: 'planner-slots-head' }, columns.map(({ key, label, today }) =>
              h('div', { key, class: 'planner-slot-head', 'data-today': today ? 'true' : undefined }, label, today && h('span', { class: 'planner-today-text' }, ` ${labels.today}`))))),
          h('div', { class: 'planner-body', role: 'list', 'aria-label': options.label }, resources.map(resource => {
            const found = layout.get(resource.id)
            const items = found?.items ?? []
            this.lines.push(items.map(({ id }) => id))
            const over = target?.resourceId === resource.id
            const at = over && preview ? place(preview) : undefined
            const meta = [resource.subtitle, resource.group, resource.capacity !== undefined && labels.capacity(resource.capacity), resource.disabled && labels.unavailable].filter(Boolean)
            return h('div', {
              key: resource.id, class: 'planner-row', role: 'listitem', 'data-resource-row': resource.id,
              'data-disabled': resource.disabled ? 'true' : undefined, 'data-conflict': found?.hasConflict ? 'true' : undefined, 'data-drop-over': over ? 'true' : undefined,
            },
              h('div', { class: 'planner-resource-cell' },
                h('span', { class: 'planner-resource-name' }, resource.name),
                meta.length > 0 && h('span', { class: 'planner-resource-meta' }, meta.join(' · ')),
                found?.hasConflict && h('span', { class: 'planner-conflict-badge' }, labels.conflict)),
              h('div', { class: 'planner-track', style: `min-block-size: ${(found?.laneCount ?? 1) * laneHeight + 0.5}rem;` },
                items.length > 0 && h('div', { key: 'items', class: 'planner-items-layer', role: 'list' }, items.map(item => this.allocationNode(item, resource, place(this.byId.get(item.id)!), locale))),
                at && h('div', { key: 'preview', class: 'planner-preview', 'aria-hidden': 'true', style: at })))
          })))),
    ]
  }

  private hours(day: string, locale: string): TimeAxis {
    const { timeZone, startHour = 8, endHour = 18 } = this.options
    const bounds = getDayBounds(day, timeZone)
    const minute = (ms: number) => Math.max(0, Math.min(bounds.durationMinutes, (ms - bounds.startMs) / 60_000))
    const shown = new Set(this.resources.map(({ id }) => id))
    const segments = this.normalized
      .filter(item => !item.allDay && item.startDate <= day && item.lastDate >= day && shown.has(item.event.resourceId ?? ''))
      .map(item => ({ day, startMinute: minute(item.startEpochMs), endMinute: minute(item.endEpochMs) }))
    return this.axis = createTimeAxis([day], segments, { timeZone, locale, startHour, endHour })
  }

  /** Where a booking is in its row. */
  private position(item: NormalizedScheduleEvent, bounds: DayBounds, columns: number): string {
    let from: number
    let to: number
    if (this.internalView === 'week') {
      from = Math.max(0, diffDaysIso(bounds.day, item.startDate))
      to = Math.min(columns, diffDaysIso(bounds.day, item.lastDate) + 1)
    } else {
      const minute = (ms: number) => Math.max(0, Math.min(bounds.durationMinutes, (ms - bounds.startMs) / 60_000))
      from = this.axis!.position(bounds.day, minute(item.startEpochMs))
      to = this.axis!.position(bounds.day, minute(item.endEpochMs), true)
    }
    const percent = (value: number) => `${Number((value / columns * 100).toFixed(4))}%`
    return `inset-inline-start: ${percent(from)}; inline-size: max(${percent(1)}, ${percent(Math.max(0, to - from))});`
  }

  private allocationNode(item: ResourceLaneItem, resource: PlannerResource, position: string, locale: string): ViewNode {
    const { labels, options } = this
    const { id, conflict } = item
    const allocation = item.event as ResourceAllocation
    const normalized = this.byId.get(id)!
    const zone = resolveTimeZone(options.timeZone)
    const clock = (ms: number) => formatTimeInZone(ms, locale, zone)
    const time = normalized.allDay ? labels.allDay
      : item.startEpochMs === item.endEpochMs ? clock(item.startEpochMs) : `${clock(item.startEpochMs)}–${clock(item.endEpochMs)}`
    const drag = this.drag?.id === id ? this.drag : undefined
    const open = h('button', {
      class: 'planner-allocation-btn', type: 'button', 'data-schedule-part': 'open',
      'aria-label': [allocation.title, resource.name, this.times(normalized), allocation.location, conflict && labels.conflict].filter(Boolean).join(', '),
    },
      h('span', { class: 'planner-allocation-title' }, allocation.title),
      h('span', { class: 'planner-allocation-time' }, drag?.target ? labels.target(this.describe(id, drag.target)) : time),
      conflict && h('span', { class: 'planner-allocation-conflict' }, labels.conflict))
    const buttons = options.readOnly ? [] : this.controls(id, '✥', {
      handle: labels.moveHandle(allocation.title), menu: labels.moveMenu(allocation.title), instructions: labels.keyboardInstructions,
    }, { handle: 'data-planner-handle', menu: 'data-planner-menu-trigger', className: 'planner-control', prefix: 'planner' })
    this.stop(id, id, [open, ...buttons])
    return h('article', {
      key: id, class: 'planner-allocation', role: 'listitem', style: `${position} inset-block-start: ${item.lane * laneHeight + 0.25}rem;`,
      'data-allocation-id': id, 'data-schedule-stop': id, 'data-color': allocation.color ?? 'primary', 'data-lane': item.lane,
      'data-continues-before': item.continuesBefore ? 'true' : undefined, 'data-continues-after': item.continuesAfter ? 'true' : undefined,
      'data-conflict': conflict ? 'true' : undefined, 'data-lifted': drag ? 'true' : undefined, 'data-pending': this.isPending(id) ? 'true' : undefined,
    }, open, buttons.length > 0 && h('div', { class: 'planner-allocation-controls' }, buttons))
  }
}
