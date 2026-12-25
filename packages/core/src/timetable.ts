import { Announcer } from './announcer.js'
import { inlineArrowStep } from './direction.js'
import type { SemanticColor } from './types.js'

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

export interface TimetableEntry {
  id: string
  day: string
  period: string
  /** Number of consecutive periods occupied. Defaults to 1. */
  span?: number
  title: string
  teacher?: string
  room?: string
  group?: string
  color?: SemanticColor
  locked?: boolean
}

export interface TimetableMoveEvent {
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
  emptyCell: string
  conflict: string
  moveHandle: (title: string) => string
  moveMenu: (title: string) => string
  previousPeriod: string
  nextPeriod: string
  previousDay: string
  nextDay: string
  moveToCell: (day: string, period: string) => string
  lifted: (title: string, day: string, period: string) => string
  movedTo: (title: string, day: string, period: string) => string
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
  label?: string
  readOnly?: boolean
  onSelectEntry?: (entry: TimetableEntry) => void
  onEntryMove?: (move: TimetableMoveEvent) => void
  labels?: Partial<TimetableLabels>
}

export const defaultTimetableLabels: TimetableLabels = {
  periodColumn: 'Lesson',
  roomFilter: 'Filter by room',
  allRooms: 'All rooms',
  emptyCell: 'Free slot',
  conflict: 'Room conflict',
  moveHandle: title => `Move ${title}`,
  moveMenu: title => `Move ${title} to…`,
  previousPeriod: 'Move to previous lesson',
  nextPeriod: 'Move to next lesson',
  previousDay: 'Move to previous day',
  nextDay: 'Move to next day',
  moveToCell: (day, period) => `Move to ${day}, lesson ${period}`,
  lifted: (title, day, period) => `Picked up ${title}. Target: ${day}, lesson ${period}. Use arrow keys, Enter to drop, Escape to cancel.`,
  movedTo: (title, day, period) => `Requested move for ${title} to ${day}, lesson ${period}.`,
  cancelled: title => `Move cancelled for ${title}.`,
  keyboardInstructions: 'Press Space or Enter to pick up, arrow keys to choose a day and lesson, Space or Enter to drop, Escape to cancel.',
}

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

interface TimetableGrab {
  entryId: string
  dayIndex: number
  periodIndex: number
}

interface TimetablePointerDrag {
  entryId: string
  pointerId: number
  startX: number
  startY: number
  active: boolean
  targetDay?: string
  targetPeriod?: string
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

export class TimetableController {
  private readonly root: HTMLElement
  private readonly readOptions: () => TimetableOptions
  private readonly announcer = new Announcer()
  private abort: AbortController | undefined
  private internalRoom: string
  private openMenuEntryId: string | undefined
  private grab: TimetableGrab | undefined
  private pointerDrag: TimetablePointerDrag | undefined
  private restoreFocusSelector: string | undefined

  constructor(root: HTMLElement, readOptions: () => TimetableOptions) {
    this.root = root
    this.readOptions = readOptions
    const initial = readOptions()
    this.internalRoom = initial.room ?? initial.defaultRoom ?? ''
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
    if (options.room !== undefined) this.internalRoom = options.room
    if (options.readOnly) {
      this.openMenuEntryId = undefined
      this.grab = undefined
      this.pointerDrag = undefined
    }
    this.render(options)
  }

  private labels(options: TimetableOptions): TimetableLabels {
    return { ...defaultTimetableLabels, ...options.labels }
  }

  private activeRoom(options: TimetableOptions): string {
    return options.room ?? this.internalRoom
  }

  private setRoom(room: string): void {
    const options = this.readOptions()
    if (options.room === undefined) this.internalRoom = room
    options.onRoomChange?.(room)
    this.render(this.readOptions())
  }

  private requestMove(entry: TimetableEntry, toDay: string, toPeriod: string): void {
    const options = this.readOptions()
    if (options.readOnly || entry.locked) return
    if (entry.day === toDay && entry.period === toPeriod) return
    const dayObj = (options.days ?? []).find(d => d.id === toDay)
    const periodObj = (options.periods ?? []).find(p => p.id === toPeriod)
    const labels = this.labels(options)
    this.announcer.announce(labels.movedTo(entry.title, dayObj?.label ?? toDay, String(periodObj?.number ?? toPeriod)))
    options.onEntryMove?.({
      entryId: entry.id,
      fromDay: entry.day,
      fromPeriod: entry.period,
      toDay,
      toPeriod,
    })
  }

  private readonly handleDocumentClick = (event: MouseEvent): void => {
    if (!this.openMenuEntryId) return
    const target = event.target as HTMLElement | null
    if (target && this.root.contains(target) && target.closest('.timetable-menu, [data-timetable-menu-trigger]')) {
      return
    }
    this.openMenuEntryId = undefined
    this.render(this.readOptions())
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const options = this.readOptions()
    const labels = this.labels(options)
    const days = options.days ?? []
    const periods = options.periods ?? []

    if (this.openMenuEntryId && event.key === 'Escape') {
      const id = this.openMenuEntryId
      this.openMenuEntryId = undefined
      event.preventDefault()
      this.restoreFocusSelector = `[data-timetable-menu-trigger="${CSS.escape(id)}"]`
      this.render(options)
      return
    }

    if (this.openMenuEntryId && (event.target as HTMLElement | null)?.closest('.timetable-menu')) {
      const items = [...this.root.querySelectorAll<HTMLButtonElement>('.timetable-menu [role="menuitem"]')]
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
    const entry = (options.entries ?? []).find(e => e.id === this.grab!.entryId)
    if (!entry) {
      this.grab = undefined
      return
    }

    const inlineStep = inlineArrowStep(event.key, this.root)
    if (inlineStep !== undefined && days.length > 0) {
      event.preventDefault()
      this.grab.dayIndex = Math.max(0, Math.min(days.length - 1, this.grab.dayIndex + inlineStep))
      const targetDay = days[this.grab.dayIndex]!
      const targetPeriod = periods[this.grab.periodIndex]
      this.announcer.announce(labels.lifted(entry.title, targetDay.label, String(targetPeriod?.number ?? '')))
      this.render(options)
      return
    }
    if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && periods.length > 0) {
      event.preventDefault()
      const delta = event.key === 'ArrowDown' ? 1 : -1
      this.grab.periodIndex = Math.max(0, Math.min(periods.length - 1, this.grab.periodIndex + delta))
      const targetDay = days[this.grab.dayIndex]
      const targetPeriod = periods[this.grab.periodIndex]!
      this.announcer.announce(labels.lifted(entry.title, targetDay?.label ?? '', String(targetPeriod.number)))
      this.render(options)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const targetDay = days[this.grab.dayIndex]
      const targetPeriod = periods[this.grab.periodIndex]
      const id = this.grab.entryId
      this.grab = undefined
      this.restoreFocusSelector = `[data-timetable-handle="${CSS.escape(id)}"]`
      if (targetDay && targetPeriod && (targetDay.id !== entry.day || targetPeriod.id !== entry.period)) {
        this.requestMove(entry, targetDay.id, targetPeriod.id)
      } else {
        this.announcer.announce(labels.cancelled(entry.title))
      }
      this.render(this.readOptions())
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      const id = this.grab.entryId
      this.grab = undefined
      this.announcer.announce(labels.cancelled(entry.title))
      this.restoreFocusSelector = `[data-timetable-handle="${CSS.escape(id)}"]`
      this.render(options)
    }
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return
    const options = this.readOptions()
    if (options.readOnly) return
    const target = event.target as HTMLElement | null
    if (target?.closest('[data-timetable-menu-trigger], .timetable-menu')) return
    const card = target?.closest<HTMLElement>('[data-entry-id]')
    if (!card?.dataset.entryId) return
    const entry = (options.entries ?? []).find(e => e.id === card.dataset.entryId)
    if (!entry || entry.locked) return

    this.pointerDrag = {
      entryId: entry.id,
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
    const cell = under?.closest<HTMLElement>('[data-cell-day][data-cell-period]')
    drag.targetDay = cell?.dataset.cellDay
    drag.targetPeriod = cell?.dataset.cellPeriod
    for (const node of this.root.querySelectorAll<HTMLElement>('[data-drop-over]')) delete node.dataset.dropOver
    if (cell) cell.dataset.dropOver = 'true'
  }

  private readonly handlePointerUp = (event: PointerEvent): void => {
    const drag = this.pointerDrag
    if (!drag || drag.pointerId !== event.pointerId) return
    this.pointerDrag = undefined
    delete this.root.dataset.dragging
    for (const node of this.root.querySelectorAll<HTMLElement>('[data-drop-over]')) delete node.dataset.dropOver
    if (!drag.active || !drag.targetDay || !drag.targetPeriod) return

    const options = this.readOptions()
    const entry = (options.entries ?? []).find(e => e.id === drag.entryId)
    if (entry) this.requestMove(entry, drag.targetDay, drag.targetPeriod)
  }

  private readonly handlePointerCancel = (): void => {
    this.pointerDrag = undefined
    delete this.root.dataset.dragging
    for (const node of this.root.querySelectorAll<HTMLElement>('[data-drop-over]')) delete node.dataset.dropOver
  }

  private computeConflicts(
    entries: readonly TimetableEntry[],
    periods: readonly TimetablePeriod[],
  ): Set<string> {
    const periodIndex = new Map(periods.map((p, i) => [p.id, i]))
    const occupied = new Map<string, string[]>()
    const conflicted = new Set<string>()

    for (const entry of entries) {
      if (!entry.room) continue
      const start = periodIndex.get(entry.period)
      if (start === undefined) continue
      const span = Math.max(1, entry.span ?? 1)
      for (let offset = 0; offset < span; offset++) {
        const key = `${entry.day}|${start + offset}|${entry.room}`
        const list = occupied.get(key)
        if (list) {
          list.push(entry.id)
          for (const id of list) conflicted.add(id)
        } else {
          occupied.set(key, [entry.id])
        }
      }
    }
    return conflicted
  }

  private render(options: TimetableOptions): void {
    const days = options.days ?? []
    const periods = options.periods ?? []
    const allEntries = options.entries ?? []
    const labels = this.labels(options)
    const activeRoom = this.activeRoom(options)

    if (options.readOnly) this.root.dataset.readOnly = 'true'
    else delete this.root.dataset.readOnly

    const rooms = [...new Set(allEntries.map(e => e.room).filter((r): r is string => Boolean(r)))].sort((a, b) => a.localeCompare(b))
    const visibleEntries = activeRoom ? allEntries.filter(e => e.room === activeRoom) : allEntries
    const conflicts = this.computeConflicts(allEntries, periods)

    const fragment = document.createDocumentFragment()

    // Toolbar with native room filter select
    if (!options.hideRoomFilter && rooms.length > 0) {
      const toolbar = el('div', 'timetable-toolbar')
      const filterLabel = el('label', 'timetable-filter-label')
      const labelSpan = el('span', 'timetable-filter-text', labels.roomFilter)
      const select = el('select', 'timetable-room-select')
      select.setAttribute('aria-label', labels.roomFilter)
      const allOpt = el('option', undefined, labels.allRooms)
      allOpt.value = ''
      select.append(allOpt)
      for (const room of rooms) {
        const opt = el('option', undefined, room)
        opt.value = room
        select.append(opt)
      }
      select.value = rooms.includes(activeRoom) ? activeRoom : ''
      select.addEventListener('change', () => this.setRoom(select.value))
      filterLabel.append(labelSpan, select)
      toolbar.append(filterLabel)
      fragment.append(toolbar)
    }

    const scrollWrap = el('div', 'timetable-scroll')
    const table = el('table', 'timetable-table')
    if (options.label) table.setAttribute('aria-label', options.label)

    const thead = el('thead')
    const headRow = el('tr')
    const corner = el('th', 'timetable-corner', labels.periodColumn)
    corner.setAttribute('scope', 'col')
    headRow.append(corner)

    for (const day of days) {
      const th = el('th', 'timetable-day-header', day.label)
      th.setAttribute('scope', 'col')
      th.dataset.dayId = day.id
      headRow.append(th)
    }
    thead.append(headRow)
    table.append(thead)

    const tbody = el('tbody')
    const periodIndex = new Map(periods.map((p, i) => [p.id, i]))
    const dayIndex = new Map(days.map((d, i) => [d.id, i]))

    for (let pIdx = 0; pIdx < periods.length; pIdx++) {
      const period = periods[pIdx]!
      const tr = el('tr')

      const th = el('th', 'timetable-period-header')
      th.setAttribute('scope', 'row')
      th.append(el('span', 'timetable-period-number', String(period.number)))
      if (period.startTime || period.endTime) {
        const time = el('span', 'timetable-period-time', [period.startTime, period.endTime].filter(Boolean).join('–'))
        th.append(time)
      } else if (period.label) {
        th.append(el('span', 'timetable-period-time', period.label))
      }
      tr.append(th)

      for (let dIdx = 0; dIdx < days.length; dIdx++) {
        const day = days[dIdx]!
        const td = el('td', 'timetable-cell')
        td.dataset.cellDay = day.id
        td.dataset.cellPeriod = period.id
        if (this.grab && this.grab.dayIndex === dIdx && this.grab.periodIndex === pIdx) {
          td.dataset.dropOver = 'true'
        }

        const cellEntries = visibleEntries.filter(e => e.day === day.id && e.period === period.id)
        if (cellEntries.length === 0) {
          const empty = el('span', 'timetable-empty', labels.emptyCell)
          td.append(empty)
        } else {
          const list = el('div', 'timetable-cell-entries')
          for (const entry of cellEntries) {
            const card = el('article', 'timetable-entry')
            card.dataset.entryId = entry.id
            card.dataset.color = entry.color ?? 'primary'
            if (entry.span && entry.span > 1) card.dataset.span = String(entry.span)
            const isConflicted = conflicts.has(entry.id)
            if (isConflicted) card.dataset.conflict = 'true'
            if (this.grab?.entryId === entry.id) card.dataset.lifted = 'true'

            const mainBtn = el('button', 'timetable-entry-btn')
            mainBtn.type = 'button'
            mainBtn.append(el('span', 'timetable-entry-title', entry.title))
            const metaParts = [entry.room, entry.teacher, entry.group].filter(Boolean)
            if (metaParts.length > 0) {
              mainBtn.append(el('span', 'timetable-entry-meta', metaParts.join(' · ')))
            }
            if (isConflicted) {
              mainBtn.append(el('span', 'timetable-conflict-badge', labels.conflict))
            }
            mainBtn.addEventListener('click', () => options.onSelectEntry?.(entry))
            card.append(mainBtn)

            if (!options.readOnly) {
              const controls = el('div', 'timetable-entry-controls')
              const handleBtn = el('button', 'timetable-control timetable-handle', '↕')
              handleBtn.type = 'button'
              handleBtn.dataset.timetableHandle = entry.id
              handleBtn.setAttribute('aria-label', labels.moveHandle(entry.title))
              handleBtn.setAttribute('aria-description', labels.keyboardInstructions)
              handleBtn.setAttribute('aria-pressed', String(this.grab?.entryId === entry.id))
              if (entry.locked) {
                handleBtn.disabled = true
              } else {
                handleBtn.addEventListener('click', ev => {
                  ev.stopPropagation()
                  if (this.grab?.entryId === entry.id) {
                    const targetDay = days[this.grab.dayIndex]
                    const targetPeriod = periods[this.grab.periodIndex]
                    this.grab = undefined
                    if (targetDay && targetPeriod) this.requestMove(entry, targetDay.id, targetPeriod.id)
                  } else {
                    this.openMenuEntryId = undefined
                    const curD = dayIndex.get(entry.day) ?? 0
                    const curP = periodIndex.get(entry.period) ?? 0
                    this.grab = { entryId: entry.id, dayIndex: curD, periodIndex: curP }
                    this.announcer.announce(labels.lifted(entry.title, day.label, String(period.number)))
                  }
                  this.restoreFocusSelector = `[data-timetable-handle="${CSS.escape(entry.id)}"]`
                  this.render(this.readOptions())
                })
              }

              const menuOpen = this.openMenuEntryId === entry.id
              const menuBtn = el('button', 'timetable-control timetable-menu-btn', '⋯')
              menuBtn.type = 'button'
              menuBtn.dataset.timetableMenuTrigger = entry.id
              menuBtn.setAttribute('aria-label', labels.moveMenu(entry.title))
              menuBtn.setAttribute('aria-haspopup', 'menu')
              menuBtn.setAttribute('aria-expanded', String(menuOpen))
              if (entry.locked) {
                menuBtn.disabled = true
              } else {
                menuBtn.addEventListener('click', ev => {
                  ev.stopPropagation()
                  this.grab = undefined
                  this.openMenuEntryId = menuOpen ? undefined : entry.id
                  this.restoreFocusSelector = menuOpen
                    ? `[data-timetable-menu-trigger="${CSS.escape(entry.id)}"]`
                    : '.timetable-menu [role="menuitem"]'
                  this.render(this.readOptions())
                })
              }

              controls.append(handleBtn, menuBtn)

              if (menuOpen && !entry.locked) {
                const menu = el('div', 'timetable-menu')
                menu.setAttribute('role', 'menu')
                menu.setAttribute('aria-label', labels.moveMenu(entry.title))

                const actions: { key: string; label: string; toDay: string; toPeriod: string }[] = []
                if (pIdx > 0) actions.push({ key: 'prev-period', label: labels.previousPeriod, toDay: day.id, toPeriod: periods[pIdx - 1]!.id })
                if (pIdx < periods.length - 1) actions.push({ key: 'next-period', label: labels.nextPeriod, toDay: day.id, toPeriod: periods[pIdx + 1]!.id })
                if (dIdx > 0) actions.push({ key: 'prev-day', label: labels.previousDay, toDay: days[dIdx - 1]!.id, toPeriod: period.id })
                if (dIdx < days.length - 1) actions.push({ key: 'next-day', label: labels.nextDay, toDay: days[dIdx + 1]!.id, toPeriod: period.id })

                for (const action of actions) {
                  const itemBtn = el('button', 'timetable-menu-item', action.label)
                  itemBtn.type = 'button'
                  itemBtn.setAttribute('role', 'menuitem')
                  itemBtn.dataset.action = action.key
                  itemBtn.addEventListener('click', ev => {
                    ev.stopPropagation()
                    this.openMenuEntryId = undefined
                    this.restoreFocusSelector = `[data-timetable-menu-trigger="${CSS.escape(entry.id)}"]`
                    this.requestMove(entry, action.toDay, action.toPeriod)
                    this.render(this.readOptions())
                  })
                  menu.append(itemBtn)
                }
                controls.append(menu)
              }

              card.append(controls)
            }

            list.append(card)
          }
          td.append(list)
        }
        tr.append(td)
      }
      tbody.append(tr)
    }

    table.append(tbody)
    scrollWrap.append(table)
    fragment.append(scrollWrap)
    this.root.replaceChildren(fragment)

    if (this.restoreFocusSelector) {
      const selector = this.restoreFocusSelector
      this.restoreFocusSelector = undefined
      this.root.querySelector<HTMLElement>(selector)?.focus()
    }
  }
}
