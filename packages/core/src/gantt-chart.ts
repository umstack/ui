import { DateFormatter } from '@internationalized/date'
import type { DayOfWeek } from '@internationalized/date'
import { Announcer } from './announcer.js'
import { dateLocale } from './date.js'
import { inlineArrowStep, isRtl } from './direction.js'
import {
  addDaysIso,
  diffDaysIso,
  enumerateDays,
  parseCalendarDateSafe,
  todayIsoDate,
} from './event-layout.js'
import type { SemanticColor } from './types.js'

export type GanttScale = 'day' | 'week' | 'month'

export interface GanttTask {
  id: string
  title: string
  /** ISO date (`YYYY-MM-DD`). */
  start: string
  /** Inclusive ISO end date (`YYYY-MM-DD`). Defaults to `start`. */
  end?: string
  /** Completion percentage `0..100`. */
  progress?: number
  group?: string
  milestone?: boolean
  /** IDs of predecessor tasks (finish-to-start links). */
  dependencies?: readonly string[]
  color?: SemanticColor
  locked?: boolean
}

export interface GanttLink {
  from: string
  to: string
  type?: 'finish-to-start' | 'start-to-start' | 'finish-to-finish'
}

export interface GanttTaskChangeEvent {
  taskId: string
  start: string
  end: string
}

export interface GanttChartLabels {
  taskColumn: string
  datesColumn: string
  scaleGroup: string
  day: string
  week: string
  month: string
  empty: string
  milestone: string
  dependsOn: (names: string) => string
  dependencyConflict: string
  progress: (percent: number) => string
  moveHandle: (title: string) => string
  moveMenu: (title: string) => string
  shiftEarlier: string
  shiftLater: string
  extendTask: string
  shortenTask: string
  lifted: (title: string, start: string, end: string) => string
  movedTo: (title: string, start: string, end: string) => string
  cancelled: (title: string) => string
  keyboardInstructions: string
}

export interface GanttChartOptions {
  tasks?: readonly GanttTask[]
  links?: readonly GanttLink[]
  /** Controlled timeline scale (`'day' | 'week' | 'month'`). */
  scale?: GanttScale
  /** Uncontrolled initial scale. Defaults to `'day'`. */
  defaultScale?: GanttScale
  onScaleChange?: (scale: GanttScale) => void
  /** Reference "today" ISO date (`YYYY-MM-DD`). */
  today?: string
  locale?: string
  firstDayOfWeek?: DayOfWeek
  label?: string
  readOnly?: boolean
  onSelectTask?: (task: GanttTask) => void
  onTaskChange?: (change: GanttTaskChangeEvent) => void
  labels?: Partial<GanttChartLabels>
}

export const defaultGanttChartLabels: GanttChartLabels = {
  taskColumn: 'Task',
  datesColumn: 'Dates',
  scaleGroup: 'Timeline scale',
  day: 'Day',
  week: 'Week',
  month: 'Month',
  empty: 'No tasks planned.',
  milestone: 'Milestone',
  dependsOn: names => `Depends on ${names}`,
  dependencyConflict: 'Dependency overlap',
  progress: percent => `${percent}% complete`,
  moveHandle: title => `Move or resize ${title}`,
  moveMenu: title => `Adjust dates for ${title}`,
  shiftEarlier: 'Shift earlier (−1 day)',
  shiftLater: 'Shift later (+1 day)',
  extendTask: 'Extend end (+1 day)',
  shortenTask: 'Shorten end (−1 day)',
  lifted: (title, start, end) => `Picked up ${title}: ${start} to ${end}. Arrow keys shift, Shift+Arrow resizes, Enter confirms, Escape cancels.`,
  movedTo: (title, start, end) => `Requested dates for ${title}: ${start} to ${end}.`,
  cancelled: title => `Date change cancelled for ${title}.`,
  keyboardInstructions: 'Press Space or Enter to pick up, Left/Right arrows to shift days, Shift+Left/Right to resize, Space or Enter to confirm, Escape to cancel.',
}

/** Pure helper for controlled owners applying a Gantt date change. */
export function updateGanttTask(
  tasks: readonly GanttTask[],
  change: GanttTaskChangeEvent,
): GanttTask[] {
  return tasks.map(task =>
    task.id === change.taskId
      ? { ...task, start: change.start, end: change.end }
      : task,
  )
}

interface NormalizedTask {
  task: GanttTask
  start: string
  end: string
  progress: number
}

interface GanttGrab {
  taskId: string
  deltaStart: number
  deltaEnd: number
}

interface GanttPointerDrag {
  taskId: string
  mode: 'move' | 'resize'
  pointerId: number
  startX: number
  trackWidth: number
  totalDays: number
  active: boolean
  deltaDays: number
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

const SVG_NS = 'http://www.w3.org/2000/svg'

export class GanttChartController {
  private readonly root: HTMLElement
  private readonly readOptions: () => GanttChartOptions
  private readonly announcer = new Announcer()
  private abort: AbortController | undefined
  private internalScale: GanttScale
  private openMenuTaskId: string | undefined
  private grab: GanttGrab | undefined
  private pointerDrag: GanttPointerDrag | undefined
  private restoreFocusSelector: string | undefined

  constructor(root: HTMLElement, readOptions: () => GanttChartOptions) {
    this.root = root
    this.readOptions = readOptions
    const initial = readOptions()
    this.internalScale = initial.scale ?? initial.defaultScale ?? 'day'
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
    if (options.scale !== undefined) this.internalScale = options.scale
    if (options.readOnly) {
      this.openMenuTaskId = undefined
      this.grab = undefined
      this.pointerDrag = undefined
    }
    this.render(options)
  }

  private labels(options: GanttChartOptions): GanttChartLabels {
    return { ...defaultGanttChartLabels, ...options.labels }
  }

  private activeScale(options: GanttChartOptions): GanttScale {
    return options.scale ?? this.internalScale
  }

  private setScale(next: GanttScale): void {
    const options = this.readOptions()
    if (next === this.activeScale(options)) return
    if (options.scale === undefined) this.internalScale = next
    options.onScaleChange?.(next)
    this.render(this.readOptions())
  }

  private normalizeTasks(tasks: readonly GanttTask[]): NormalizedTask[] {
    const seen = new Set<string>()
    const result: NormalizedTask[] = []
    for (const task of tasks) {
      if (!task.id || seen.has(task.id)) continue
      const parsedStart = parseCalendarDateSafe(task.start)
      if (!parsedStart) continue
      seen.add(task.id)
      const parsedEnd = task.milestone ? parsedStart : (parseCalendarDateSafe(task.end) ?? parsedStart)
      const start = parsedStart.toString()
      const end = parsedEnd.compare(parsedStart) < 0 ? start : parsedEnd.toString()
      const progress = Math.max(0, Math.min(100, Math.round(task.progress ?? 0)))
      result.push({ task, start, end, progress })
    }
    return result
  }

  private collectLinks(options: GanttChartOptions, tasks: readonly NormalizedTask[]): GanttLink[] {
    const validIds = new Set(tasks.map(t => t.task.id))
    const seen = new Set<string>()
    const links: GanttLink[] = []
    const push = (from: string, to: string, type: GanttLink['type'] = 'finish-to-start') => {
      if (from === to || !validIds.has(from) || !validIds.has(to)) return
      const key = `${from}->${to}:${type}`
      if (seen.has(key)) return
      seen.add(key)
      links.push({ from, to, type })
    }
    for (const { task } of tasks) {
      for (const dep of task.dependencies ?? []) push(dep, task.id, 'finish-to-start')
    }
    for (const link of options.links ?? []) push(link.from, link.to, link.type ?? 'finish-to-start')
    return links
  }

  private requestChange(task: NormalizedTask, deltaStart: number, deltaEnd: number): void {
    const options = this.readOptions()
    if (options.readOnly || task.task.locked) return
    const nextStart = addDaysIso(task.start, deltaStart)
    let nextEnd = task.task.milestone ? nextStart : addDaysIso(task.end, deltaEnd)
    if (nextEnd < nextStart) nextEnd = nextStart
    if (nextStart === task.start && nextEnd === task.end) return
    const labels = this.labels(options)
    this.announcer.announce(labels.movedTo(task.task.title, nextStart, nextEnd))
    options.onTaskChange?.({ taskId: task.task.id, start: nextStart, end: nextEnd })
  }

  private readonly handleDocumentClick = (event: MouseEvent): void => {
    if (!this.openMenuTaskId) return
    const target = event.target as HTMLElement | null
    if (target && this.root.contains(target) && target.closest('.gantt-menu, [data-gantt-menu-trigger]')) return
    this.openMenuTaskId = undefined
    this.render(this.readOptions())
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const options = this.readOptions()
    const labels = this.labels(options)

    if (this.openMenuTaskId && event.key === 'Escape') {
      const id = this.openMenuTaskId
      this.openMenuTaskId = undefined
      event.preventDefault()
      this.restoreFocusSelector = `[data-gantt-menu-trigger="${CSS.escape(id)}"]`
      this.render(options)
      return
    }

    if (this.openMenuTaskId && (event.target as HTMLElement | null)?.closest('.gantt-menu')) {
      const items = [...this.root.querySelectorAll<HTMLButtonElement>('.gantt-menu [role="menuitem"]')]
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
    const tasks = this.normalizeTasks(options.tasks ?? [])
    const entry = tasks.find(t => t.task.id === this.grab!.taskId)
    if (!entry) {
      this.grab = undefined
      return
    }

    const step = inlineArrowStep(event.key, this.root)
    if (step !== undefined) {
      event.preventDefault()
      if (event.shiftKey && !entry.task.milestone) {
        const candidateEnd = addDaysIso(entry.end, this.grab.deltaEnd + step)
        const currentStart = addDaysIso(entry.start, this.grab.deltaStart)
        if (candidateEnd >= currentStart) this.grab.deltaEnd += step
      } else {
        this.grab.deltaStart += step
        this.grab.deltaEnd += step
      }
      const nextStart = addDaysIso(entry.start, this.grab.deltaStart)
      const nextEnd = entry.task.milestone ? nextStart : addDaysIso(entry.end, this.grab.deltaEnd)
      this.announcer.announce(labels.lifted(entry.task.title, nextStart, nextEnd))
      this.render(options)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      const { taskId, deltaStart, deltaEnd } = this.grab
      this.grab = undefined
      this.restoreFocusSelector = `[data-gantt-handle="${CSS.escape(taskId)}"]`
      if (deltaStart !== 0 || deltaEnd !== 0) {
        this.requestChange(entry, deltaStart, deltaEnd)
      } else {
        this.announcer.announce(labels.cancelled(entry.task.title))
      }
      this.render(this.readOptions())
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      const id = this.grab.taskId
      this.grab = undefined
      this.announcer.announce(labels.cancelled(entry.task.title))
      this.restoreFocusSelector = `[data-gantt-handle="${CSS.escape(id)}"]`
      this.render(options)
    }
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return
    const options = this.readOptions()
    if (options.readOnly) return
    const target = event.target as HTMLElement | null
    if (target?.closest('[data-gantt-menu-trigger], .gantt-menu')) return
    const resizeHandle = target?.closest<HTMLElement>('[data-gantt-resize]')
    const bar = target?.closest<HTMLElement>('[data-task-id]')
    if (!bar?.dataset.taskId) return
    const tasks = this.normalizeTasks(options.tasks ?? [])
    const entry = tasks.find(t => t.task.id === bar.dataset.taskId)
    if (!entry || entry.task.locked) return
    const track = bar.closest<HTMLElement>('.gantt-track')
    const totalDays = Number(track?.dataset.totalDays || 1)
    const rect = track?.getBoundingClientRect()

    this.pointerDrag = {
      taskId: entry.task.id,
      mode: resizeHandle && !entry.task.milestone ? 'resize' : 'move',
      pointerId: event.pointerId,
      startX: event.clientX,
      trackWidth: Math.max(100, rect?.width || 400),
      totalDays: Math.max(1, totalDays),
      active: false,
      deltaDays: 0,
    }
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const drag = this.pointerDrag
    if (!drag || drag.pointerId !== event.pointerId) return
    const rawDx = event.clientX - drag.startX
    if (!drag.active && Math.abs(rawDx) < 4) return
    drag.active = true
    this.root.dataset.dragging = 'true'
    const dirSign = isRtl(this.root) ? -1 : 1
    const dayWidth = drag.trackWidth / drag.totalDays
    drag.deltaDays = Math.round((rawDx * dirSign) / Math.max(1, dayWidth))
  }

  private readonly handlePointerUp = (event: PointerEvent): void => {
    const drag = this.pointerDrag
    if (!drag || drag.pointerId !== event.pointerId) return
    this.pointerDrag = undefined
    delete this.root.dataset.dragging
    if (!drag.active || drag.deltaDays === 0) return
    const options = this.readOptions()
    const tasks = this.normalizeTasks(options.tasks ?? [])
    const entry = tasks.find(t => t.task.id === drag.taskId)
    if (!entry) return
    if (drag.mode === 'resize') this.requestChange(entry, 0, drag.deltaDays)
    else this.requestChange(entry, drag.deltaDays, drag.deltaDays)
  }

  private readonly handlePointerCancel = (): void => {
    this.pointerDrag = undefined
    delete this.root.dataset.dragging
  }

  private render(options: GanttChartOptions): void {
    const labels = this.labels(options)
    const scale = this.activeScale(options)
    const loc = dateLocale(options.locale)
    const todayStr = options.today ?? todayIsoDate()
    const tasks = this.normalizeTasks(options.tasks ?? [])
    const links = this.collectLinks(options, tasks)

    this.root.dataset.scale = scale
    if (options.readOnly) this.root.dataset.readOnly = 'true'
    else delete this.root.dataset.readOnly

    const fragment = document.createDocumentFragment()

    // Toolbar
    const toolbar = el('div', 'gantt-toolbar')
    const scaleGroup = el('div', 'gantt-scales')
    scaleGroup.setAttribute('role', 'group')
    scaleGroup.setAttribute('aria-label', labels.scaleGroup)
    const scales: [GanttScale, string][] = [
      ['day', labels.day],
      ['week', labels.week],
      ['month', labels.month],
    ]
    for (const [mode, text] of scales) {
      const btn = el('button', 'gantt-scale-btn', text)
      btn.type = 'button'
      btn.dataset.scaleMode = mode
      btn.setAttribute('aria-pressed', String(scale === mode))
      btn.addEventListener('click', () => this.setScale(mode))
      scaleGroup.append(btn)
    }
    toolbar.append(scaleGroup)
    fragment.append(toolbar)

    if (tasks.length === 0) {
      fragment.append(el('p', 'gantt-empty', labels.empty))
      this.root.replaceChildren(fragment)
      return
    }

    let minDate = tasks[0]!.start
    let maxDate = tasks[0]!.end
    for (const t of tasks) {
      if (t.start < minDate) minDate = t.start
      if (t.end > maxDate) maxDate = t.end
    }
    // Add a small buffer at start/end so shifts and arrows have breathing room.
    const rangeStart = addDaysIso(minDate, -1)
    const rangeEnd = addDaysIso(maxDate, 2)
    const days = enumerateDays(rangeStart, rangeEnd)
    const totalDays = Math.max(1, days.length)
    const taskMap = new Map(tasks.map((t, index) => [t.task.id, { entry: t, index }]))

    // Timeline header ticks
    const ticks: { label: string; span: number }[] = []
    if (scale === 'day') {
      const fmt = new DateFormatter(loc, { month: 'short', day: 'numeric', timeZone: 'UTC' })
      for (const d of days) {
        const parsed = parseCalendarDateSafe(d)!
        ticks.push({ label: fmt.format(parsed.toDate('UTC')), span: 1 })
      }
    } else if (scale === 'week') {
      const fmt = new DateFormatter(loc, { month: 'short', day: 'numeric', timeZone: 'UTC' })
      for (let i = 0; i < days.length; i += 7) {
        const parsed = parseCalendarDateSafe(days[i]!)!
        ticks.push({ label: fmt.format(parsed.toDate('UTC')), span: Math.min(7, days.length - i) })
      }
    } else {
      const fmt = new DateFormatter(loc, { month: 'short', year: 'numeric', timeZone: 'UTC' })
      let i = 0
      while (i < days.length) {
        const parsed = parseCalendarDateSafe(days[i]!)!
        const ym = `${parsed.year}-${parsed.month}`
        let span = 1
        while (i + span < days.length) {
          const next = parseCalendarDateSafe(days[i + span]!)!
          if (`${next.year}-${next.month}` !== ym) break
          span++
        }
        ticks.push({ label: fmt.format(parsed.toDate('UTC')), span })
        i += span
      }
    }

    const scroll = el('div', 'gantt-scroll')
    const grid = el('div', 'gantt-grid')

    // Header row
    const head = el('div', 'gantt-header')
    head.append(el('div', 'gantt-col-task', labels.taskColumn))
    const timelineHead = el('div', 'gantt-timeline-head')
    timelineHead.style.gridTemplateColumns = `repeat(${totalDays}, minmax(2.25rem, 1fr))`
    for (const tick of ticks) {
      const cell = el('div', 'gantt-tick', tick.label)
      cell.style.gridColumn = `span ${tick.span}`
      timelineHead.append(cell)
    }
    head.append(timelineHead)
    grid.append(head)

    // Rows container
    const body = el('div', 'gantt-body')
    const rowsWrap = el('div', 'gantt-rows')
    const barPositions = new Map<string, { startPct: number; endPct: number; rowIndex: number }>()
    const ROW_HEIGHT = 44

    for (let rowIndex = 0; rowIndex < tasks.length; rowIndex++) {
      const item = tasks[rowIndex]!
      const { task } = item
      const isGrabbed = this.grab?.taskId === task.id
      const displayStart = isGrabbed ? addDaysIso(item.start, this.grab!.deltaStart) : item.start
      const displayEnd = isGrabbed
        ? (task.milestone ? displayStart : addDaysIso(item.end, this.grab!.deltaEnd))
        : item.end

      const startOffset = diffDaysIso(rangeStart, displayStart)
      const spanDays = Math.max(1, diffDaysIso(displayStart, displayEnd) + 1)
      const startPct = Math.max(0, Math.min(100, (startOffset / totalDays) * 100))
      const widthPct = Math.max(100 / totalDays, Math.min(100 - startPct, (spanDays / totalDays) * 100))
      barPositions.set(task.id, { startPct, endPct: startPct + widthPct, rowIndex })

      // Check finish-to-start dependency conflicts
      const predecessors = links.filter(l => l.to === task.id)
      const predNames = predecessors
        .map(l => taskMap.get(l.from)?.entry.task.title)
        .filter((n): n is string => Boolean(n))
      const hasDepConflict = predecessors.some(l => {
        if (l.type !== 'finish-to-start') return false
        const pred = taskMap.get(l.from)?.entry
        return pred ? displayStart < pred.end : false
      })

      const row = el('div', 'gantt-row')
      row.dataset.taskRow = task.id
      if (hasDepConflict) row.dataset.conflict = 'true'

      const info = el('div', 'gantt-task-info')
      const titleBtn = el('button', 'gantt-task-title', task.title)
      titleBtn.type = 'button'
      titleBtn.addEventListener('click', () => options.onSelectTask?.(task))
      info.append(titleBtn)

      const metaBits: string[] = [
        task.milestone ? `${labels.milestone} · ${displayStart}` : `${displayStart} → ${displayEnd}`,
      ]
      if (!task.milestone && task.progress !== undefined) metaBits.push(`${item.progress}%`)
      if (predNames.length > 0) metaBits.push(labels.dependsOn(predNames.join(', ')))
      if (hasDepConflict) metaBits.push(labels.dependencyConflict)
      info.append(el('span', 'gantt-task-meta', metaBits.join(' · ')))

      if (!options.readOnly) {
        const controls = el('div', 'gantt-row-controls')
        const handleBtn = el('button', 'gantt-control gantt-handle', '↔')
        handleBtn.type = 'button'
        handleBtn.dataset.ganttHandle = task.id
        handleBtn.setAttribute('aria-label', labels.moveHandle(task.title))
        handleBtn.setAttribute('aria-description', labels.keyboardInstructions)
        handleBtn.setAttribute('aria-pressed', String(isGrabbed))
        if (task.locked) {
          handleBtn.disabled = true
        } else {
          handleBtn.addEventListener('click', () => {
            if (this.grab?.taskId === task.id) {
              const { deltaStart, deltaEnd } = this.grab
              this.grab = undefined
              if (deltaStart !== 0 || deltaEnd !== 0) this.requestChange(item, deltaStart, deltaEnd)
            } else {
              this.openMenuTaskId = undefined
              this.grab = { taskId: task.id, deltaStart: 0, deltaEnd: 0 }
              this.announcer.announce(labels.lifted(task.title, item.start, item.end))
            }
            this.restoreFocusSelector = `[data-gantt-handle="${CSS.escape(task.id)}"]`
            this.render(this.readOptions())
          })
        }

        const menuOpen = this.openMenuTaskId === task.id
        const menuBtn = el('button', 'gantt-control gantt-menu-btn', '⋯')
        menuBtn.type = 'button'
        menuBtn.dataset.ganttMenuTrigger = task.id
        menuBtn.setAttribute('aria-label', labels.moveMenu(task.title))
        menuBtn.setAttribute('aria-haspopup', 'menu')
        menuBtn.setAttribute('aria-expanded', String(menuOpen))
        if (task.locked) {
          menuBtn.disabled = true
        } else {
          menuBtn.addEventListener('click', ev => {
            ev.stopPropagation()
            this.grab = undefined
            this.openMenuTaskId = menuOpen ? undefined : task.id
            this.restoreFocusSelector = menuOpen
              ? `[data-gantt-menu-trigger="${CSS.escape(task.id)}"]`
              : '.gantt-menu [role="menuitem"]'
            this.render(this.readOptions())
          })
        }

        controls.append(handleBtn, menuBtn)

        if (menuOpen && !task.locked) {
          const menu = el('div', 'gantt-menu')
          menu.setAttribute('role', 'menu')
          menu.setAttribute('aria-label', labels.moveMenu(task.title))

          const actions: { key: string; label: string; dStart: number; dEnd: number }[] = [
            { key: 'shift-earlier', label: labels.shiftEarlier, dStart: -1, dEnd: -1 },
            { key: 'shift-later', label: labels.shiftLater, dStart: 1, dEnd: 1 },
          ]
          if (!task.milestone) {
            actions.push(
              { key: 'extend', label: labels.extendTask, dStart: 0, dEnd: 1 },
              { key: 'shorten', label: labels.shortenTask, dStart: 0, dEnd: -1 },
            )
          }

          for (const action of actions) {
            const btn = el('button', 'gantt-menu-item', action.label)
            btn.type = 'button'
            btn.setAttribute('role', 'menuitem')
            btn.dataset.action = action.key
            btn.addEventListener('click', ev => {
              ev.stopPropagation()
              this.openMenuTaskId = undefined
              this.restoreFocusSelector = `[data-gantt-menu-trigger="${CSS.escape(task.id)}"]`
              this.requestChange(item, action.dStart, action.dEnd)
              this.render(this.readOptions())
            })
            menu.append(btn)
          }
          controls.append(menu)
        }
        info.append(controls)
      }

      const track = el('div', 'gantt-track')
      track.dataset.totalDays = String(totalDays)

      // Today marker
      const todayOffset = diffDaysIso(rangeStart, todayStr)
      if (todayOffset >= 0 && todayOffset < totalDays) {
        const marker = el('div', 'gantt-today-line')
        marker.setAttribute('aria-hidden', 'true')
        marker.style.insetInlineStart = `${((todayOffset + 0.5) / totalDays) * 100}%`
        track.append(marker)
      }

      const bar = el('div', task.milestone ? 'gantt-bar gantt-milestone' : 'gantt-bar')
      bar.dataset.taskId = task.id
      bar.dataset.color = task.color ?? 'primary'
      if (isGrabbed) bar.dataset.lifted = 'true'
      if (hasDepConflict) bar.dataset.conflict = 'true'
      bar.style.insetInlineStart = `${startPct}%`
      bar.style.inlineSize = task.milestone ? '1.5rem' : `${widthPct}%`

      if (!task.milestone && item.progress > 0) {
        const fill = el('div', 'gantt-bar-progress')
        fill.style.inlineSize = `${item.progress}%`
        fill.setAttribute('aria-hidden', 'true')
        bar.append(fill)
      }

      const barLabel = el('span', 'gantt-bar-label', task.milestone ? '◆' : task.title)
      bar.append(barLabel)

      if (!options.readOnly && !task.locked && !task.milestone) {
        const resizer = el('span', 'gantt-resize-handle')
        resizer.dataset.ganttResize = task.id
        resizer.setAttribute('aria-hidden', 'true')
        bar.append(resizer)
      }

      track.append(bar)
      row.append(info, track)
      rowsWrap.append(row)
    }

    body.append(rowsWrap)

    // Decorative SVG dependency arrows (relationships are also exposed as text in `.gantt-task-meta`)
    if (links.length > 0) {
      const svg = document.createElementNS(SVG_NS, 'svg')
      svg.setAttribute('class', 'gantt-links')
      svg.setAttribute('aria-hidden', 'true')
      svg.setAttribute('viewBox', `0 0 100 ${tasks.length * ROW_HEIGHT}`)
      svg.setAttribute('preserveAspectRatio', 'none')

      for (const link of links) {
        const from = barPositions.get(link.from)
        const to = barPositions.get(link.to)
        if (!from || !to) continue
        const x1 = link.type === 'start-to-start' ? from.startPct : from.endPct
        const y1 = from.rowIndex * ROW_HEIGHT + ROW_HEIGHT / 2
        const x2 = link.type === 'finish-to-finish' ? to.endPct : to.startPct
        const y2 = to.rowIndex * ROW_HEIGHT + ROW_HEIGHT / 2
        const midX = (x1 + x2) / 2
        const path = document.createElementNS(SVG_NS, 'path')
        path.setAttribute('class', 'gantt-link-path')
        path.dataset.from = link.from
        path.dataset.to = link.to
        path.setAttribute('d', `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`)
        svg.append(path)
      }
      body.append(svg)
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
