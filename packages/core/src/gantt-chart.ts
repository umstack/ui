import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { DateFormatter, startOfWeek } from '@internationalized/date'
import type { CalendarDate, DayOfWeek } from '@internationalized/date'
import { dateLocale } from './date.js'
import { isRtl } from './direction.js'
import { addDaysIso, diffDaysIso, parseCalendarDateSafe, todayIsoDate } from './event-layout.js'
import { ScheduleController } from './schedule-controller.js'
import type { ScheduleMenuAction, ScheduleMoveAnswer } from './schedule-controller.js'
import type { SemanticColor } from './types.js'
import { h } from './view-node.js'
import type { ViewNode } from './view-node.js'

export type GanttScale = 'day' | 'week' | 'month'

export interface GanttTask {
  id: string
  title: string
  /** ISO date (`YYYY-MM-DD`). */
  start: string
  /** Inclusive ISO end date (`YYYY-MM-DD`). A task without one is shown on its first day, with an open end. */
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

export interface GanttTaskChangeEvent extends ScheduleMoveAnswer {
  taskId: string
  start: string
  /** Left out when a task without an end was shifted. */
  end?: string
}

export interface GanttChartLabels {
  taskColumn: string
  scaleGroup: string
  day: string
  week: string
  month: string
  empty: string
  milestone: string
  /** The date of today in words, above the chart. */
  today: (date: string) => string
  /** A task without an end date. */
  noEnd: (start: string) => string
  dependsOn: (names: string) => string
  dependencyConflict: string
  /** The task depends on itself, directly or through other tasks. */
  dependencyCycle: string
  /** Links to tasks that are not in the chart. */
  dependencyMissing: (ids: string) => string
  progress: (percent: number) => string
  moveHandle: (title: string) => string
  moveMenu: (title: string) => string
  shiftEarlier: string
  shiftLater: string
  extendTask: string
  shortenTask: string
  lifted: (title: string, dates: string) => string
  /** The owner has not answered yet. */
  moving: (title: string, dates: string) => string
  movedTo: (title: string, dates: string) => string
  /** The owner refused the change. */
  returned: (title: string, dates: string) => string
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
  /** Update `tasks` to accept the change, or leave them as they are to refuse it. Return a promise to answer later. */
  onTaskChange?: (change: GanttTaskChangeEvent) => unknown
  labels?: Partial<GanttChartLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

const ganttChartLabels = /* @__PURE__ */ labelTable<GanttChartLabels>(({ t }) => ({
  taskColumn: t('ganttChart.taskColumn', 'Task'),
  scaleGroup: t('ganttChart.scaleGroup', 'Timeline scale'),
  day: t('ganttChart.day', 'Day'),
  week: t('ganttChart.week', 'Week'),
  month: t('ganttChart.month', 'Month'),
  empty: t('ganttChart.empty', 'No tasks planned.'),
  milestone: t('ganttChart.milestone', 'Milestone'),
  today: date => t('ganttChart.today', 'Today: {date}', { date }),
  noEnd: start => t('ganttChart.noEnd', '{start}, no end date', { start }),
  dependsOn: names => t('ganttChart.dependsOn', 'Depends on {names}', { names }),
  dependencyConflict: t('ganttChart.dependencyConflict', 'Dependency overlap'),
  dependencyCycle: t('ganttChart.dependencyCycle', 'Circular dependency'),
  dependencyMissing: ids => t('ganttChart.dependencyMissing', 'Missing task: {ids}', { ids }),
  progress: percent => t('ganttChart.progress', '{percent}% complete', { percent }),
  moveHandle: title => t('ganttChart.moveHandle', 'Move or resize {title}', { title }),
  moveMenu: title => t('ganttChart.moveMenu', 'Adjust dates for {title}', { title }),
  shiftEarlier: t('ganttChart.shiftEarlier', 'Shift earlier (−1 day)'),
  shiftLater: t('ganttChart.shiftLater', 'Shift later (+1 day)'),
  extendTask: t('ganttChart.extendTask', 'Extend end (+1 day)'),
  shortenTask: t('ganttChart.shortenTask', 'Shorten end (−1 day)'),
  lifted: (title, dates) => t('ganttChart.lifted', 'Picked up {title}: {dates}. Arrow keys shift, Shift+Arrow resizes, Enter confirms, Escape cancels.', { title, dates }),
  moving: (title, dates) => t('ganttChart.moving', 'Changing {title} to {dates}…', { title, dates }),
  movedTo: (title, dates) => t('ganttChart.movedTo', '{title} is now {dates}.', { title, dates }),
  returned: (title, dates) => t('ganttChart.returned', '{title} was not changed. It is still {dates}.', { title, dates }),
  cancelled: title => t('ganttChart.cancelled', 'Date change cancelled for {title}.', { title }),
  keyboardInstructions: t('ganttChart.keyboardInstructions', 'Press Space or Enter to pick up, Left/Right arrows to shift days, Shift+Left/Right to resize, Space or Enter to confirm, Escape to cancel.'),
}))

/** Pure helper for controlled owners applying a Gantt date change. */
export function updateGanttTask(
  tasks: readonly GanttTask[],
  change: Pick<GanttTaskChangeEvent, 'taskId' | 'start' | 'end'>,
): GanttTask[] {
  return tasks.map(task =>
    task.id === change.taskId
      ? { ...task, start: change.start, ...(change.end !== undefined ? { end: change.end } : {}) }
      : task,
  )
}

type GanttChange = Omit<GanttTaskChangeEvent, 'waitUntil'>
interface Dates { start: string; end: string | undefined }
interface NormalizedTask {
  task: GanttTask
  start: string
  /** The last day in the chart. */
  end: string
  openEnd: boolean
}
interface PointerOrigin { x: number; dayWidth: number; resize: boolean; from: Dates }
type TickUnit = GanttScale | 'year'
type LinkType = NonNullable<GanttLink['type']>

const tickUnits: TickUnit[] = ['day', 'week', 'month', 'year']
/** More ticks cannot be read and make the chart slow. A longer plan gets the next unit. */
const mostTicks = 400

function normalizeTask(task: GanttTask, target?: Dates): NormalizedTask | undefined {
  const start = parseCalendarDateSafe(target?.start ?? task.start)?.toString()
  if (!start) return undefined
  const end = task.milestone ? undefined : parseCalendarDateSafe(target ? target.end : task.end)?.toString()
  return { task, start, end: end !== undefined && end > start ? end : start, openEnd: end === undefined && !task.milestone }
}

/** The tasks that depend on themselves, directly or through others (Tarjan, without recursion). */
function tasksInCycles(links: readonly GanttLink[]): Map<string, number> {
  const next = new Map<string, string[]>()
  for (const { from, to } of links) {
    const list = next.get(from)
    if (list) list.push(to)
    else next.set(from, [to])
  }
  const order = new Map<string, number>()
  const low = new Map<string, number>()
  const stack: string[] = []
  const onStack = new Set<string>()
  const cycles = new Map<string, number>()
  for (const root of next.keys()) {
    if (order.has(root)) continue
    const work = [{ id: root, at: 0 }]
    while (work.length) {
      const top = work.at(-1)!
      if (top.at === 0) {
        order.set(top.id, order.size)
        low.set(top.id, order.get(top.id)!)
        stack.push(top.id)
        onStack.add(top.id)
      }
      const to = next.get(top.id)?.[top.at++]
      if (to !== undefined) {
        if (!order.has(to)) work.push({ id: to, at: 0 })
        else if (onStack.has(to)) low.set(top.id, Math.min(low.get(top.id)!, order.get(to)!))
        continue
      }
      work.pop()
      const parent = work.at(-1)
      if (parent) low.set(parent.id, Math.min(low.get(parent.id)!, low.get(top.id)!))
      if (low.get(top.id) !== order.get(top.id)) continue
      const members = stack.splice(stack.lastIndexOf(top.id))
      for (const id of members) onStack.delete(id)
      if (members.length > 1 || next.get(top.id)?.includes(top.id)) for (const id of members) cycles.set(id, order.get(top.id)!)
    }
  }
  return cycles
}

export class GanttChartController extends ScheduleController<GanttChartOptions, Dates, GanttChange> {
  /** The content for server HTML. */
  static html(options: GanttChartOptions): string { return new GanttChartController(undefined, () => options).html() }

  private internalScale: GanttScale
  private tasks: NormalizedTask[] = []
  private byId = new Map<string, NormalizedTask>()
  private totalDays = 1

  constructor(root: HTMLElement | undefined, readOptions: () => GanttChartOptions) {
    super(root, readOptions, 'gantt')
    this.internalScale = this.options.scale ?? this.options.defaultScale ?? 'day'
  }

  protected prepare(): void {
    const { options } = this
    if (options.scale !== undefined) this.internalScale = options.scale
    this.byId = new Map()
    for (const task of this.withPending(options.tasks ?? [], updateGanttTask)) {
      const item = task.id && !this.byId.has(task.id) ? normalizeTask(task) : undefined
      if (item) this.byId.set(task.id, item)
    }
    this.tasks = [...this.byId.values()]
  }

  private get labels(): GanttChartLabels { return ganttChartLabels(this.options.labels, this.options.i18n) }

  protected itemTitle(id: string) { return this.byId.get(id)?.task.title }
  protected isLocked(id: string) { return Boolean(this.byId.get(id)?.task.locked) }
  private owned(id: string) {
    const task = this.options.tasks?.find(task => task.id === id)
    return task && normalizeTask(task)
  }
  protected placeKey(id: string) {
    const item = this.owned(id)
    return item && [item.start, item.end, item.openEnd].join()
  }
  protected describe(id: string, target?: Dates): string {
    const task = this.byId.get(id)?.task
    const item = target ? task && normalizeTask(task, target) : this.owned(id)
    return item ? this.dates(item) : ''
  }
  private dates({ start, end, openEnd }: NormalizedTask): string {
    const format = new DateFormatter(dateLocale(this.options.locale ?? this.options.i18n?.locale), { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    const at = (day: string) => parseCalendarDateSafe(day)!.toDate('UTC')
    if (openEnd) return this.labels.noEnd(format.format(at(start)))
    return start === end ? format.format(at(start)) : format.formatRange(at(start), at(end))
  }

  protected messages() {
    const { lifted, moving, movedTo, returned, cancelled, moveMenu: menu } = this.labels
    return { lifted, moving, movedTo, returned, cancelled, menu }
  }
  protected initialTarget(id: string): Dates | undefined {
    const item = this.byId.get(id)
    return item && { start: item.start, end: item.openEnd ? undefined : item.end }
  }

  /** A task without an end keeps it open when it is shifted, and gets one when it is resized. */
  private shifted(id: string, from: Dates, days: number, resize: boolean): Dates | undefined {
    const task = this.byId.get(id)?.task
    if (!task || !days || (resize && task.milestone)) return undefined
    if (!resize) return { start: addDaysIso(from.start, days), end: from.end && addDaysIso(from.end, days) }
    const end = addDaysIso(from.end ?? from.start, days)
    return end < from.start ? undefined : { start: from.start, end }
  }

  protected step(id: string, target: Dates, { inline, resize }: { inline: number; resize: boolean }) { return this.shifted(id, target, inline, resize) }

  protected createMove(id: string, target: Dates): GanttChange | undefined {
    const from = this.initialTarget(id)
    if (!from || (from.start === target.start && from.end === target.end)) return undefined
    return { taskId: id, start: target.start, ...(target.end !== undefined ? { end: target.end } : {}) }
  }
  protected notify(change: GanttChange) { return this.options.onTaskChange?.(change as GanttTaskChangeEvent) }

  protected override menuActions(id: string): ScheduleMenuAction[] {
    const { labels } = this
    return [
      { key: 'shift-earlier', label: labels.shiftEarlier },
      { key: 'shift-later', label: labels.shiftLater },
      ...this.byId.get(id)?.task.milestone ? [] : [{ key: 'extend', label: labels.extendTask }, { key: 'shorten', label: labels.shortenTask }],
    ]
  }
  protected override chooseAction(id: string, action: string) {
    return this.shifted(id, this.initialTarget(id)!, action === 'shift-later' || action === 'extend' ? 1 : -1, action === 'extend' || action === 'shorten')
  }

  protected override pointerOrigin(id: string, key: string, event: PointerEvent): PointerOrigin | false {
    const target = event.target as Element
    // The names of the tasks do not move with the pointer.
    if (!target.closest('.gantt-bar, .gantt-handle')) return false
    const track = [...this.root!.querySelectorAll<HTMLElement>('.gantt-row')].find(row => row.dataset.taskRow === key)!.querySelector('.gantt-track')!
    const { width } = track.getBoundingClientRect()
    return {
      x: event.clientX,
      dayWidth: Math.max(0.01, width / this.totalDays) * (isRtl(this.root!) ? -1 : 1),
      resize: Boolean(target.closest('[data-gantt-resize]')),
      from: this.initialTarget(id)!,
    }
  }
  protected override pointerTarget(id: string, origin: unknown, x: number): Dates | undefined {
    const { x: start, dayWidth, resize, from } = origin as PointerOrigin
    const days = Math.round((x - start) / dayWidth)
    if (!days) return from
    return this.shifted(id, from, days, resize) ?? { start: from.start, end: from.start }
  }

  protected clicked(target: Element): void {
    const scale = target.closest<HTMLElement>('[data-scale-mode]')?.dataset.scaleMode as GanttScale | undefined
    if (scale && scale !== this.internalScale) {
      if (this.options.scale === undefined) this.internalScale = scale
      this.options.onScaleChange?.(scale)
      this.render()
    }
    const id = target.closest('.gantt-task-title, .gantt-bar')?.closest<HTMLElement>('[data-task-row]')?.dataset.taskRow
    const item = id === undefined ? undefined : this.byId.get(id)
    if (item) this.options.onSelectTask?.(item.task)
  }

  protected rootData() { return { 'data-scale': this.internalScale } }

  private links(): { links: Required<GanttLink>[]; missing: Map<string, string[]> } {
    const seen = new Set<string>()
    const links: Required<GanttLink>[] = []
    const missing = new Map<string, string[]>()
    const miss = (id: string, other: string) => {
      const list = missing.get(id) ?? []
      if (!list.includes(other)) list.push(other)
      missing.set(id, list)
    }
    const add = (from: string, to: string, type: LinkType) => {
      const hasFrom = this.byId.has(from)
      const hasTo = this.byId.has(to)
      if (hasTo && !hasFrom) miss(to, from)
      if (hasFrom && !hasTo) miss(from, to)
      const key = JSON.stringify([from, to, type])
      if (!hasFrom || !hasTo || seen.has(key)) return
      seen.add(key)
      links.push({ from, to, type })
    }
    for (const { task } of this.tasks) for (const from of task.dependencies ?? []) add(from, task.id, 'finish-to-start')
    for (const { from, to, type = 'finish-to-start' } of this.options.links ?? []) add(from, to, type)
    return { links, missing }
  }

  /** Whether a task starts or ends too early for a link. A milestone is a moment, so it can share the day. */
  private overlaps(from: NormalizedTask, to: NormalizedTask, type: LinkType): boolean {
    if (type === 'start-to-start') return to.start < from.start
    if (type === 'finish-to-finish') return to.end < from.end
    return from.task.milestone || to.task.milestone ? to.start < from.end : to.start <= from.end
  }

  private ticks(from: CalendarDate, totalDays: number, locale: string): { unit: TickUnit; ticks: { key: string; label: string; days: number; today: boolean }[] } {
    const today = this.today
    const first = from.toString()
    let ticks: { key: string; label: string; days: number; today: boolean }[] = []
    let unit: TickUnit = this.internalScale
    for (const candidate of tickUnits.slice(tickUnits.indexOf(this.internalScale))) {
      unit = candidate
      const length = { day: 1, week: 7, month: 28, year: 365 }[unit]
      if (unit !== 'year' && totalDays / length > mostTicks) continue
      const years = Math.max(1, Math.ceil(totalDays / 365 / mostTicks))
      const format = new DateFormatter(locale, {
        timeZone: 'UTC',
        ...unit === 'year' ? { year: 'numeric' } : unit === 'month' ? { month: 'short', year: 'numeric' } : { month: 'short', day: 'numeric' },
      })
      let day = from
      let at = 0
      ticks = []
      while (at < totalDays) {
        const next = unit === 'day' ? day.add({ days: 1 })
          : unit === 'week' ? startOfWeek(day, locale, this.options.firstDayOfWeek).add({ days: 7 })
          : unit === 'month' ? day.set({ day: 1 }).add({ months: 1 })
          : day.set({ month: 1, day: 1 }).add({ years })
        const end = Math.min(totalDays, diffDaysIso(first, next.toString()))
        // The year 9999 has no next one.
        const days = end > at ? end - at : totalDays - at
        const key = day.toString()
        ticks.push({ key, label: format.format(day.toDate('UTC')), days, today: key <= today && today < next.toString() })
        at += days
        day = next
      }
      break
    }
    return { unit, ticks }
  }

  private get today() { return this.options.today ?? todayIsoDate() }

  protected view(): ViewNode[] {
    const { labels, options, internalScale: scale, today } = this
    const locale = dateLocale(options.locale ?? options.i18n?.locale)
    const todayDate = parseCalendarDateSafe(today)
    const toolbar = h('div', { key: 'toolbar', class: 'gantt-toolbar' },
      todayDate && h('span', { class: 'gantt-today-text' }, labels.today(new DateFormatter(locale, { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(todayDate.toDate('UTC')))),
      h('div', { class: 'gantt-scales', role: 'group', 'aria-label': labels.scaleGroup },
        (['day', 'week', 'month'] as const).map(mode => h('button', { class: 'gantt-scale-btn', type: 'button', 'data-scale-mode': mode, 'aria-pressed': String(scale === mode) }, labels[mode]))))
    if (this.tasks.length === 0) return [toolbar, h('p', { key: 'empty', class: 'gantt-empty' }, labels.empty)]

    const { drag } = this
    const shown = new Map(this.byId)
    const lifted = drag?.target && this.byId.get(drag.id)
    if (lifted) shown.set(drag.id, normalizeTask(lifted.task, drag.target)!)
    // The dates stay under the pointer during a drag, so the chart does not grow with the task then.
    const ranged = drag?.mode === 'pointer' ? this.tasks : [...shown.values()]
    let first = ranged[0]!.start
    let last = ranged[0]!.end
    for (const { start, end } of ranged) {
      if (start < first) first = start
      if (end > last) last = end
    }
    // Room around the first and the last task.
    const from = parseCalendarDateSafe(addDaysIso(first, -1))!
    const totalDays = this.totalDays = diffDaysIso(from.toString(), last) + 3
    const { unit, ticks } = this.ticks(from, totalDays, locale)
    const offset = (day: string) => diffDaysIso(from.toString(), day)
    const percent = (days: number) => Number((days / totalDays * 100).toFixed(4))

    const { links, missing } = this.links()
    const cycles = tasksInCycles(links)
    const inCycle = ({ from, to }: GanttLink) => cycles.has(from) && cycles.get(from) === cycles.get(to)
    const incoming = new Map<string, Required<GanttLink>[]>()
    for (const link of links) {
      const list = incoming.get(link.to)
      if (list) list.push(link)
      else incoming.set(link.to, [link])
    }

    const todayAt = offset(today)
    const showToday = todayAt >= 0 && todayAt < totalDays
    const rowIndex = new Map(this.tasks.map(({ task }, index) => [task.id, index]))
    this.lines = [this.tasks.map(({ task }) => task.id)]
    const rows = this.tasks.map(({ task }) => {
      const item = shown.get(task.id)!
      const before = incoming.get(task.id) ?? []
      const conflict = before.some(link => !inCycle(link) && this.overlaps(shown.get(link.from)!, item, link.type))
      // A milestone is drawn around the middle of its day.
      const start = Math.max(0, offset(item.start)) + (task.milestone ? 0.5 : 0)
      const days = Math.max(0, Math.min(totalDays, offset(item.end) + 1) - Math.floor(start))
      return this.rowNode(item, {
        notes: [
          before.length > 0 && labels.dependsOn([...new Set(before.map(({ from }) => shown.get(from)!.task.title))].join(', ')),
          cycles.has(task.id) && labels.dependencyCycle,
          missing.has(task.id) && labels.dependencyMissing(missing.get(task.id)!.join(', ')),
          conflict && labels.dependencyConflict,
        ].filter(note => typeof note === 'string'),
        conflict: conflict || cycles.has(task.id),
        style: `inset-inline-start: ${percent(start)}%; inline-size: ${percent(days)}%;`,
        marker: showToday && h('div', { key: 'today', class: 'gantt-today-line', 'aria-hidden': 'true', style: `inset-inline-start: ${percent(todayAt + 0.5)}%;` }),
      })
    })

    const paths = links.map(({ from, to, type }) => {
      const source = shown.get(from)!
      const target = shown.get(to)!
      const middle = (item: NormalizedTask) => percent(offset(item.start) + 0.5)
      const x1 = source.task.milestone ? middle(source) : percent(offset(type === 'start-to-start' ? source.start : source.end) + (type === 'start-to-start' ? 0 : 1))
      const x2 = target.task.milestone ? middle(target) : percent(offset(type === 'finish-to-finish' ? target.end : target.start) + (type === 'finish-to-finish' ? 1 : 0))
      const y1 = rowIndex.get(from)! + 0.5
      const y2 = rowIndex.get(to)! + 0.5
      const turn = Number(((x1 + x2) / 2).toFixed(4))
      return h('path', { key: `${type}:${from}:${to}`, class: 'gantt-link-path', 'data-from': from, 'data-to': to, d: `M ${x1} ${y1} L ${turn} ${y1} L ${turn} ${y2} L ${x2} ${y2}` })
    })

    return [
      toolbar,
      h('div', { key: 'chart', class: 'gantt-scroll' },
        h('div', { class: 'gantt-grid', 'data-ticks': unit, style: `--gantt-days: ${totalDays};` },
          h('div', { class: 'gantt-header', 'aria-hidden': 'true' },
            h('div', { class: 'gantt-col-task' }, labels.taskColumn),
            h('div', { class: 'gantt-timeline-head' }, ticks.map(tick =>
              h('div', { key: tick.key, class: 'gantt-tick', 'data-today': tick.today ? 'true' : undefined, style: `flex: ${tick.days} 1 0;` }, tick.label)))),
          h('div', { class: 'gantt-body' },
            h('div', { class: 'gantt-rows', role: 'list', 'aria-label': options.label }, rows),
            paths.length > 0 && h('svg', { key: 'links', class: 'gantt-links', 'aria-hidden': 'true', viewBox: `0 0 100 ${rows.length}`, preserveAspectRatio: 'none' }, paths)))),
    ]
  }

  private rowNode(item: NormalizedTask, look: { notes: string[]; conflict: boolean; style: string; marker: ViewNode | false }): ViewNode {
    const { labels, options } = this
    const { task } = item
    const progress = task.progress === undefined || task.milestone ? undefined : Math.max(0, Math.min(100, Math.round(task.progress)))
    const lifted = this.drag?.id === task.id ? 'true' : undefined
    const pending = this.isPending(task.id) ? 'true' : undefined
    const dates = this.dates(item)
    const conflict = look.conflict ? 'true' : undefined
    const open = h('button', {
      class: 'gantt-task-title', type: 'button', 'data-schedule-part': 'open',
      'aria-label': [task.title, task.milestone && labels.milestone, dates, task.group, progress !== undefined && labels.progress(progress), ...look.notes].filter(Boolean).join(', '),
    }, task.title)
    const buttons = options.readOnly ? [] : this.controls(task.id, '↔', {
      handle: labels.moveHandle(task.title), menu: labels.moveMenu(task.title), instructions: labels.keyboardInstructions,
    }, { handle: 'data-gantt-handle', menu: 'data-gantt-menu-trigger', className: 'gantt-control', prefix: 'gantt' })
    this.stop(task.id, task.id, [open, ...buttons])
    return h('div', { key: task.id, class: 'gantt-row', role: 'listitem', 'data-task-row': task.id, 'data-schedule-stop': task.id, 'data-conflict': conflict, 'data-lifted': lifted, 'data-pending': pending },
      h('div', { class: 'gantt-task-info' },
        open,
        buttons.length > 0 && h('div', { class: 'gantt-row-controls' }, buttons),
        h('span', { class: 'gantt-task-meta' }, [task.milestone && labels.milestone, dates, task.group, progress !== undefined && `${progress}%`, ...look.notes].filter(Boolean).join(' · '))),
      h('div', { class: 'gantt-track' },
        look.marker,
        h('div', {
          key: 'bar', class: `gantt-bar${task.milestone ? ' gantt-milestone' : ''}`, style: look.style, 'data-task-id': task.id, 'data-color': task.color ?? 'primary',
          'data-lifted': lifted, 'data-conflict': conflict, 'data-open-end': item.openEnd ? 'true' : undefined, 'data-locked': options.readOnly || task.locked ? 'true' : undefined, 'aria-hidden': 'true',
        },
          Boolean(progress) && h('div', { key: 'progress', class: 'gantt-bar-progress', style: `inline-size: ${progress}%;` }),
          h('span', { key: 'label', class: 'gantt-bar-label' }, task.milestone ? '◆' : task.title),
          !options.readOnly && !task.locked && !task.milestone && h('span', { key: 'resize', class: 'gantt-resize-handle', 'data-gantt-resize': task.id }))))
  }
}
