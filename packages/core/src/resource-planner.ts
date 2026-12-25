import { DateFormatter } from '@internationalized/date'
import type { DayOfWeek } from '@internationalized/date'
import { Announcer } from './announcer.js'
import { dateLocale } from './date.js'
import { inlineArrowStep } from './direction.js'
import {
  buildWeekDays,
  formatDayHeading,
  getDayHourSlots,
  layoutResourceAllocations,
  moveScheduleEvent,
  parseCalendarDateSafe,
  shiftScheduleDate,
  todayIsoDate,
} from './event-layout.js'
import type { ScheduleEvent } from './event-layout.js'

export type ResourcePlannerView = 'day' | 'week'

export interface PlannerResource {
  id: string
  name: string
  group?: string
  subtitle?: string
  capacity?: number
  disabled?: boolean
}

export interface ResourceAllocation extends ScheduleEvent {
  resourceId: string
}

export interface ResourceAllocationMoveEvent {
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
  capacity: (count: number) => string
  moveHandle: (title: string) => string
  moveMenu: (title: string) => string
  shiftEarlier: string
  shiftLater: string
  moveToResource: (name: string) => string
  lifted: (title: string, resource: string, start: string) => string
  movedTo: (title: string, resource: string, start: string) => string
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
  startHour?: number
  endHour?: number
  /** Step minutes when shifting in day view. Defaults to 30. */
  stepMinutes?: number
  label?: string
  readOnly?: boolean
  onSelectAllocation?: (allocation: ResourceAllocation) => void
  onAllocationMove?: (move: ResourceAllocationMoveEvent) => void
  labels?: Partial<ResourcePlannerLabels>
}

export const defaultResourcePlannerLabels: ResourcePlannerLabels = {
  resourceColumn: 'Resource',
  previous: 'Previous period',
  next: 'Next period',
  today: 'Today',
  viewGroup: 'Planner view',
  day: 'Day',
  week: 'Week',
  groupFilter: 'Filter by group',
  allGroups: 'All groups',
  empty: 'No resources configured.',
  conflict: 'Double-booked',
  capacity: count => `Capacity ${count}`,
  moveHandle: title => `Move ${title}`,
  moveMenu: title => `Reassign ${title}`,
  shiftEarlier: 'Shift earlier',
  shiftLater: 'Shift later',
  moveToResource: name => `Assign to ${name}`,
  lifted: (title, resource, start) => `Picked up ${title}. Target: ${resource}, ${start}. Use arrow keys, Enter to drop, Escape to cancel.`,
  movedTo: (title, resource, start) => `Requested move for ${title} to ${resource} at ${start}.`,
  cancelled: title => `Move cancelled for ${title}.`,
  keyboardInstructions: 'Press Space or Enter to pick up, Up/Down to change resource, Left/Right to shift time, Space or Enter to drop, Escape to cancel.',
}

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

interface PlannerGrab {
  allocationId: string
  resourceIndex: number
  deltaDays: number
  deltaMinutes: number
}

interface PlannerPointerDrag {
  allocationId: string
  pointerId: number
  startX: number
  startY: number
  active: boolean
  targetResourceId?: string
  targetDay?: string
  targetMinute?: number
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

export class ResourcePlannerController {
  private readonly root: HTMLElement
  private readonly readOptions: () => ResourcePlannerOptions
  private readonly announcer = new Announcer()
  private abort: AbortController | undefined
  private internalView: ResourcePlannerView
  private internalDate: string
  private internalGroup: string
  private openMenuId: string | undefined
  private grab: PlannerGrab | undefined
  private pointerDrag: PlannerPointerDrag | undefined
  private restoreFocusSelector: string | undefined

  constructor(root: HTMLElement, readOptions: () => ResourcePlannerOptions) {
    this.root = root
    this.readOptions = readOptions
    const initial = readOptions()
    this.internalView = initial.view ?? initial.defaultView ?? 'day'
    this.internalDate = initial.date ?? initial.defaultDate ?? initial.today ?? todayIsoDate(initial.timeZone)
    this.internalGroup = initial.group ?? initial.defaultGroup ?? ''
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
    if (options.group !== undefined) this.internalGroup = options.group
    if (options.readOnly) {
      this.openMenuId = undefined
      this.grab = undefined
      this.pointerDrag = undefined
    }
    this.render(options)
  }

  private labels(options: ResourcePlannerOptions): ResourcePlannerLabels {
    return { ...defaultResourcePlannerLabels, ...options.labels }
  }

  private activeView(options: ResourcePlannerOptions): ResourcePlannerView {
    return options.view ?? this.internalView
  }

  private activeDate(options: ResourcePlannerOptions): string {
    return options.date ?? this.internalDate
  }

  private activeGroup(options: ResourcePlannerOptions): string {
    return options.group ?? this.internalGroup
  }

  private setView(next: ResourcePlannerView): void {
    const options = this.readOptions()
    if (next === this.activeView(options)) return
    if (options.view === undefined) this.internalView = next
    this.openMenuId = undefined
    this.grab = undefined
    options.onViewChange?.(next)
    this.render(this.readOptions())
  }

  private setDate(next: string): void {
    const options = this.readOptions()
    if (options.date === undefined) this.internalDate = next
    this.openMenuId = undefined
    this.grab = undefined
    options.onDateChange?.(next)
    this.render(this.readOptions())
  }

  private setGroup(next: string): void {
    const options = this.readOptions()
    if (options.group === undefined) this.internalGroup = next
    options.onGroupChange?.(next)
    this.render(this.readOptions())
  }

  private stepPeriod(direction: -1 | 1): void {
    const options = this.readOptions()
    const current = parseCalendarDateSafe(this.activeDate(options))
    if (!current) return
    const delta = this.activeView(options) === 'week' ? direction * 7 : direction
    this.setDate(current.add({ days: delta }).toString())
  }

  private visibleResources(options: ResourcePlannerOptions): PlannerResource[] {
    const all = options.resources ?? []
    const group = this.activeGroup(options)
    return group ? all.filter(r => r.group === group) : [...all]
  }

  private requestMove(
    allocation: ResourceAllocation,
    toResourceId: string,
    deltaDays: number,
    deltaMinutes: number,
  ): void {
    const options = this.readOptions()
    if (options.readOnly || allocation.locked) return
    const targetResource = (options.resources ?? []).find(r => r.id === toResourceId)
    if (!targetResource || targetResource.disabled) return
    const nextStart = shiftScheduleDate(allocation.start, deltaDays, allocation.allDay ? 0 : deltaMinutes, options.timeZone)
    const nextEnd = allocation.end
      ? shiftScheduleDate(allocation.end, deltaDays, allocation.allDay ? 0 : deltaMinutes, options.timeZone)
      : undefined
    if (toResourceId === allocation.resourceId && nextStart === allocation.start && nextEnd === allocation.end) return

    const labels = this.labels(options)
    this.announcer.announce(labels.movedTo(allocation.title, targetResource.name, nextStart))
    options.onAllocationMove?.({
      allocationId: allocation.id,
      fromResourceId: allocation.resourceId,
      toResourceId,
      start: nextStart,
      end: nextEnd,
    })
  }

  private readonly handleDocumentClick = (event: MouseEvent): void => {
    if (!this.openMenuId) return
    const target = event.target as HTMLElement | null
    if (target && this.root.contains(target) && target.closest('.planner-menu, [data-planner-menu-trigger]')) return
    this.openMenuId = undefined
    this.render(this.readOptions())
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const options = this.readOptions()
    const labels = this.labels(options)
    const resources = this.visibleResources(options)

    if (this.openMenuId && event.key === 'Escape') {
      const id = this.openMenuId
      this.openMenuId = undefined
      event.preventDefault()
      this.restoreFocusSelector = `[data-planner-menu-trigger="${CSS.escape(id)}"]`
      this.render(options)
      return
    }

    if (this.openMenuId && (event.target as HTMLElement | null)?.closest('.planner-menu')) {
      const items = [...this.root.querySelectorAll<HTMLButtonElement>('.planner-menu [role="menuitem"]')]
      const currentIdx = items.indexOf(event.target as HTMLButtonElement)
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        if (items.length > 0) {
          const next = (currentIdx + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
          items[next]?.focus()
        }
        return
      }
    }

    if (!this.grab) return
    const allocation = (options.allocations ?? []).find(a => a.id === this.grab!.allocationId)
    if (!allocation || resources.length === 0) {
      this.grab = undefined
      return
    }

    const view = this.activeView(options)
    const step = Math.max(5, options.stepMinutes ?? 30)
    const inlineStep = inlineArrowStep(event.key, this.root)
    if (inlineStep !== undefined) {
      event.preventDefault()
      if (view === 'week') this.grab.deltaDays += inlineStep
      else this.grab.deltaMinutes += inlineStep * step
      const res = resources[this.grab.resourceIndex]!
      const preview = shiftScheduleDate(allocation.start, this.grab.deltaDays, this.grab.deltaMinutes, options.timeZone)
      this.announcer.announce(labels.lifted(allocation.title, res.name, preview))
      this.render(options)
      return
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const delta = event.key === 'ArrowDown' ? 1 : -1
      let nextIdx = this.grab.resourceIndex + delta
      while (nextIdx >= 0 && nextIdx < resources.length && resources[nextIdx]!.disabled) nextIdx += delta
      if (nextIdx >= 0 && nextIdx < resources.length) {
        this.grab.resourceIndex = nextIdx
        const res = resources[nextIdx]!
        const preview = shiftScheduleDate(allocation.start, this.grab.deltaDays, this.grab.deltaMinutes, options.timeZone)
        this.announcer.announce(labels.lifted(allocation.title, res.name, preview))
        this.render(options)
      }
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const targetRes = resources[this.grab.resourceIndex]
      const { allocationId, deltaDays, deltaMinutes } = this.grab
      this.grab = undefined
      this.restoreFocusSelector = `[data-planner-handle="${CSS.escape(allocationId)}"]`
      if (targetRes && (targetRes.id !== allocation.resourceId || deltaDays !== 0 || deltaMinutes !== 0)) {
        this.requestMove(allocation, targetRes.id, deltaDays, deltaMinutes)
      } else {
        this.announcer.announce(labels.cancelled(allocation.title))
      }
      this.render(this.readOptions())
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      const id = this.grab.allocationId
      this.grab = undefined
      this.announcer.announce(labels.cancelled(allocation.title))
      this.restoreFocusSelector = `[data-planner-handle="${CSS.escape(id)}"]`
      this.render(options)
    }
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return
    const options = this.readOptions()
    if (options.readOnly) return
    const target = event.target as HTMLElement | null
    if (target?.closest('[data-planner-menu-trigger], .planner-menu')) return
    const card = target?.closest<HTMLElement>('[data-allocation-id]')
    if (!card?.dataset.allocationId) return
    const allocation = (options.allocations ?? []).find(a => a.id === card.dataset.allocationId)
    if (!allocation || allocation.locked) return

    this.pointerDrag = {
      allocationId: allocation.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
    }
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const drag = this.pointerDrag
    if (!drag || drag.pointerId !== event.pointerId) return
    if (!drag.active && Math.abs(event.clientX - drag.startX) < 4 && Math.abs(event.clientY - drag.startY) < 4) return
    drag.active = true
    this.root.dataset.dragging = 'true'

    const under = document.elementFromPoint?.(event.clientX, event.clientY) as HTMLElement | null
    const row = under?.closest<HTMLElement>('[data-resource-row]')
    const slot = under?.closest<HTMLElement>('[data-planner-slot]')
    drag.targetResourceId = row?.dataset.resourceRow
    drag.targetDay = slot?.dataset.slotDay
    drag.targetMinute = slot?.dataset.slotMinute ? Number(slot.dataset.slotMinute) : undefined

    for (const node of this.root.querySelectorAll<HTMLElement>('[data-drop-over]')) delete node.dataset.dropOver
    if (row) row.dataset.dropOver = 'true'
  }

  private readonly handlePointerUp = (event: PointerEvent): void => {
    const drag = this.pointerDrag
    if (!drag || drag.pointerId !== event.pointerId) return
    this.pointerDrag = undefined
    delete this.root.dataset.dragging
    for (const node of this.root.querySelectorAll<HTMLElement>('[data-drop-over]')) delete node.dataset.dropOver
    if (!drag.active || !drag.targetResourceId) return

    const options = this.readOptions()
    const allocation = (options.allocations ?? []).find(a => a.id === drag.allocationId)
    if (!allocation) return

    let deltaDays = 0
    if (drag.targetDay) {
      const fromDay = parseCalendarDateSafe(allocation.start)
      const toDay = parseCalendarDateSafe(drag.targetDay)
      if (fromDay && toDay) {
        deltaDays = Math.round((toDay.toDate('UTC').getTime() - fromDay.toDate('UTC').getTime()) / 86_400_000)
      }
    }
    this.requestMove(allocation, drag.targetResourceId, deltaDays, 0)
  }

  private readonly handlePointerCancel = (): void => {
    this.pointerDrag = undefined
    delete this.root.dataset.dragging
    for (const node of this.root.querySelectorAll<HTMLElement>('[data-drop-over]')) delete node.dataset.dropOver
  }

  private render(options: ResourcePlannerOptions): void {
    const labels = this.labels(options)
    const view = this.activeView(options)
    const anchor = this.activeDate(options)
    const loc = dateLocale(options.locale)
    const tz = options.timeZone
    const todayStr = options.today ?? todayIsoDate(tz)
    const startHour = options.startHour ?? 8
    const endHour = options.endHour ?? 18
    const step = Math.max(5, options.stepMinutes ?? 30)

    this.root.dataset.view = view
    if (options.readOnly) this.root.dataset.readOnly = 'true'
    else delete this.root.dataset.readOnly

    const allResources = options.resources ?? []
    const resources = this.visibleResources(options)
    const allocations = options.allocations ?? []
    const groups = [...new Set(allResources.map(r => r.group).filter((g): g is string => Boolean(g)))].sort((a, b) => a.localeCompare(b))

    const days = view === 'week'
      ? buildWeekDays(anchor, { locale: loc, firstDayOfWeek: options.firstDayOfWeek })
      : [anchor]
    const rangeStart = days[0]!
    const rangeEnd = days[days.length - 1]!

    const fragment = document.createDocumentFragment()

    // Toolbar
    const toolbar = el('div', 'planner-toolbar')
    const nav = el('div', 'planner-nav')
    const prevBtn = el('button', 'planner-nav-btn', '‹')
    prevBtn.type = 'button'
    prevBtn.dataset.nav = 'prev'
    prevBtn.setAttribute('aria-label', labels.previous)
    prevBtn.addEventListener('click', () => this.stepPeriod(-1))

    const todayBtn = el('button', 'planner-nav-btn planner-today-btn', labels.today)
    todayBtn.type = 'button'
    todayBtn.dataset.nav = 'today'
    todayBtn.addEventListener('click', () => this.setDate(todayStr))

    const nextBtn = el('button', 'planner-nav-btn', '›')
    nextBtn.type = 'button'
    nextBtn.dataset.nav = 'next'
    nextBtn.setAttribute('aria-label', labels.next)
    nextBtn.addEventListener('click', () => this.stepPeriod(1))
    nav.append(prevBtn, todayBtn, nextBtn)

    const anchorDate = parseCalendarDateSafe(anchor)
    const headingText = view === 'week'
      ? `${formatDayHeading(rangeStart, loc)} – ${formatDayHeading(rangeEnd, loc)}`
      : anchorDate
        ? new DateFormatter(loc, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(anchorDate.toDate('UTC'))
        : anchor
    const heading = el('h2', 'planner-title', headingText)
    heading.setAttribute('aria-live', 'polite')

    const rightControls = el('div', 'planner-controls')
    if (groups.length > 0) {
      const filterLabel = el('label', 'planner-filter-label')
      filterLabel.append(el('span', 'planner-filter-text', labels.groupFilter))
      const select = el('select', 'planner-group-select')
      select.setAttribute('aria-label', labels.groupFilter)
      const allOpt = el('option', undefined, labels.allGroups)
      allOpt.value = ''
      select.append(allOpt)
      for (const g of groups) {
        const opt = el('option', undefined, g)
        opt.value = g
        select.append(opt)
      }
      select.value = groups.includes(this.activeGroup(options)) ? this.activeGroup(options) : ''
      select.addEventListener('change', () => this.setGroup(select.value))
      filterLabel.append(select)
      rightControls.append(filterLabel)
    }

    const viewSwitch = el('div', 'planner-views')
    viewSwitch.setAttribute('role', 'group')
    viewSwitch.setAttribute('aria-label', labels.viewGroup)
    const views: [ResourcePlannerView, string][] = [
      ['day', labels.day],
      ['week', labels.week],
    ]
    for (const [mode, text] of views) {
      const btn = el('button', 'planner-view-btn', text)
      btn.type = 'button'
      btn.dataset.viewMode = mode
      btn.setAttribute('aria-pressed', String(view === mode))
      btn.addEventListener('click', () => this.setView(mode))
      viewSwitch.append(btn)
    }
    rightControls.append(viewSwitch)
    toolbar.append(nav, heading, rightControls)
    fragment.append(toolbar)

    if (resources.length === 0) {
      fragment.append(el('p', 'planner-empty', labels.empty))
      this.root.replaceChildren(fragment)
      return
    }

    const columns = view === 'day'
      ? getDayHourSlots(anchor, { timeZone: tz, locale: loc, startHour, endHour }).map(slot => ({
          key: String(slot.offsetMinutes),
          label: slot.isRepeated ? `${slot.label} (2)` : slot.label,
          day: anchor,
          minute: slot.offsetMinutes,
        }))
      : days.map(day => ({
          key: day,
          label: formatDayHeading(day, loc),
          day,
          minute: undefined as number | undefined,
        }))

    const layoutMap = layoutResourceAllocations(allocations, rangeStart, rangeEnd, {
      timeZone: tz,
      startHour: view === 'day' ? startHour : undefined,
      endHour: view === 'day' ? endHour : undefined,
    })

    const scroll = el('div', 'planner-scroll')
    const grid = el('div', 'planner-grid')
    grid.setAttribute('role', 'grid')
    if (options.label) grid.setAttribute('aria-label', options.label)

    // Header row
    const head = el('div', 'planner-header')
    head.setAttribute('role', 'row')
    const resColHead = el('div', 'planner-resource-head', labels.resourceColumn)
    resColHead.setAttribute('role', 'columnheader')
    head.append(resColHead)

    const slotsHead = el('div', 'planner-slots-head')
    slotsHead.style.gridTemplateColumns = `repeat(${Math.max(1, columns.length)}, minmax(4.5rem, 1fr))`
    for (const col of columns) {
      const th = el('div', 'planner-slot-head', col.label)
      th.setAttribute('role', 'columnheader')
      if (view === 'week' && col.day === todayStr) th.dataset.today = 'true'
      slotsHead.append(th)
    }
    head.append(slotsHead)
    grid.append(head)

    // Resource rows
    const body = el('div', 'planner-body')
    for (let rIdx = 0; rIdx < resources.length; rIdx++) {
      const resource = resources[rIdx]!
      const groupLayout = layoutMap.get(resource.id)
      const laneCount = Math.max(1, groupLayout?.laneCount ?? 1)

      const row = el('div', 'planner-row')
      row.setAttribute('role', 'row')
      row.dataset.resourceRow = resource.id
      if (resource.disabled) row.dataset.disabled = 'true'
      if (groupLayout?.hasConflict) row.dataset.conflict = 'true'
      if (this.grab && this.grab.resourceIndex === rIdx) row.dataset.dropOver = 'true'

      const rowHead = el('div', 'planner-resource-cell')
      rowHead.setAttribute('role', 'rowheader')
      rowHead.append(el('span', 'planner-resource-name', resource.name))
      const subBits = [
        resource.subtitle,
        resource.group,
        resource.capacity !== undefined ? labels.capacity(resource.capacity) : undefined,
      ].filter(Boolean)
      if (subBits.length > 0) {
        rowHead.append(el('span', 'planner-resource-meta', subBits.join(' · ')))
      }
      if (groupLayout?.hasConflict) {
        rowHead.append(el('span', 'planner-conflict-badge', labels.conflict))
      }

      const track = el('div', 'planner-track')
      track.setAttribute('role', 'gridcell')
      track.style.minBlockSize = `${Math.max(48, laneCount * 42 + 8)}px`

      const bgSlots = el('div', 'planner-bg-slots')
      bgSlots.style.gridTemplateColumns = `repeat(${Math.max(1, columns.length)}, minmax(4.5rem, 1fr))`
      for (const col of columns) {
        const slotEl = el('div', 'planner-bg-slot')
        slotEl.dataset.plannerSlot = col.key
        slotEl.dataset.slotDay = col.day
        if (col.minute !== undefined) slotEl.dataset.slotMinute = String(col.minute)
        bgSlots.append(slotEl)
      }
      track.append(bgSlots)

      const itemsLayer = el('div', 'planner-items-layer')
      for (const item of groupLayout?.items ?? []) {
        const allocation = item.event as ResourceAllocation
        const card = el('article', 'planner-allocation')
        card.dataset.allocationId = allocation.id
        card.dataset.color = allocation.color ?? 'primary'
        card.dataset.lane = String(item.lane)
        if (item.conflict) card.dataset.conflict = 'true'
        if (this.grab?.allocationId === allocation.id) card.dataset.lifted = 'true'

        card.style.insetInlineStart = `${item.startPercent}%`
        card.style.inlineSize = `max(3.5rem, ${Math.max(2, item.endPercent - item.startPercent)}%)`
        card.style.insetBlockStart = `${item.lane * 42 + 4}px`

        const btn = el('button', 'planner-allocation-btn')
        btn.type = 'button'
        btn.append(el('span', 'planner-allocation-title', allocation.title))
        if (item.conflict) {
          btn.append(el('span', 'planner-allocation-conflict', labels.conflict))
        }
        btn.addEventListener('click', () => options.onSelectAllocation?.(allocation))
        card.append(btn)

        if (!options.readOnly) {
          const controls = el('div', 'planner-allocation-controls')
          const handleBtn = el('button', 'planner-control planner-handle', '✥')
          handleBtn.type = 'button'
          handleBtn.dataset.plannerHandle = allocation.id
          handleBtn.setAttribute('aria-label', labels.moveHandle(allocation.title))
          handleBtn.setAttribute('aria-description', labels.keyboardInstructions)
          handleBtn.setAttribute('aria-pressed', String(this.grab?.allocationId === allocation.id))
          if (allocation.locked) {
            handleBtn.disabled = true
          } else {
            handleBtn.addEventListener('click', ev => {
              ev.stopPropagation()
              if (this.grab?.allocationId === allocation.id) {
                const targetRes = resources[this.grab.resourceIndex]
                const { deltaDays, deltaMinutes } = this.grab
                this.grab = undefined
                if (targetRes) this.requestMove(allocation, targetRes.id, deltaDays, deltaMinutes)
              } else {
                this.openMenuId = undefined
                this.grab = { allocationId: allocation.id, resourceIndex: rIdx, deltaDays: 0, deltaMinutes: 0 }
                this.announcer.announce(labels.lifted(allocation.title, resource.name, allocation.start))
              }
              this.restoreFocusSelector = `[data-planner-handle="${CSS.escape(allocation.id)}"]`
              this.render(this.readOptions())
            })
          }

          const menuOpen = this.openMenuId === allocation.id
          const menuBtn = el('button', 'planner-control planner-menu-btn', '⋯')
          menuBtn.type = 'button'
          menuBtn.dataset.plannerMenuTrigger = allocation.id
          menuBtn.setAttribute('aria-label', labels.moveMenu(allocation.title))
          menuBtn.setAttribute('aria-haspopup', 'menu')
          menuBtn.setAttribute('aria-expanded', String(menuOpen))
          if (allocation.locked) {
            menuBtn.disabled = true
          } else {
            menuBtn.addEventListener('click', ev => {
              ev.stopPropagation()
              this.grab = undefined
              this.openMenuId = menuOpen ? undefined : allocation.id
              this.restoreFocusSelector = menuOpen
                ? `[data-planner-menu-trigger="${CSS.escape(allocation.id)}"]`
                : '.planner-menu [role="menuitem"]'
              this.render(this.readOptions())
            })
          }

          controls.append(handleBtn, menuBtn)

          if (menuOpen && !allocation.locked) {
            const menu = el('div', 'planner-menu')
            menu.setAttribute('role', 'menu')
            menu.setAttribute('aria-label', labels.moveMenu(allocation.title))

            const actions: { key: string; label: string; toResource: string; dDays: number; dMin: number }[] = [
              {
                key: 'earlier',
                label: labels.shiftEarlier,
                toResource: allocation.resourceId,
                dDays: view === 'week' ? -1 : 0,
                dMin: view === 'day' ? -step : 0,
              },
              {
                key: 'later',
                label: labels.shiftLater,
                toResource: allocation.resourceId,
                dDays: view === 'week' ? 1 : 0,
                dMin: view === 'day' ? step : 0,
              },
            ]

            for (const other of allResources) {
              if (other.id === allocation.resourceId || other.disabled) continue
              actions.push({
                key: `resource-${other.id}`,
                label: labels.moveToResource(other.name),
                toResource: other.id,
                dDays: 0,
                dMin: 0,
              })
            }

            for (const action of actions) {
              const itemBtn = el('button', 'planner-menu-item', action.label)
              itemBtn.type = 'button'
              itemBtn.setAttribute('role', 'menuitem')
              itemBtn.dataset.action = action.key
              itemBtn.addEventListener('click', ev => {
                ev.stopPropagation()
                this.openMenuId = undefined
                this.restoreFocusSelector = `[data-planner-menu-trigger="${CSS.escape(allocation.id)}"]`
                this.requestMove(allocation, action.toResource, action.dDays, action.dMin)
                this.render(this.readOptions())
              })
              menu.append(itemBtn)
            }
            controls.append(menu)
          }

          card.append(controls)
        }

        itemsLayer.append(card)
      }
      track.append(itemsLayer)

      row.append(rowHead, track)
      body.append(row)
    }

    grid.append(body)
    scroll.append(grid)
    fragment.append(scroll)
    this.root.replaceChildren(fragment)

    if (this.restoreFocusSelector) {
      const selector = this.restoreFocusSelector
      this.restoreFocusSelector = undefined
      this.root.querySelector<HTMLElement>(selector)?.focus()
    }
  }
}
