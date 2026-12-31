import '@umstack/core/css/dropdown'
import '@umstack/core/css/gantt-chart'
import { GanttChartController } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import type {
  DayOfWeek,
  GanttChartLabels,
  GanttChartOptions,
  GanttLink,
  GanttScale,
  GanttTask,
  GanttTaskChangeEvent,
} from '@umstack/core'

export { updateGanttTask } from '@umstack/core'
export type {
  GanttChartLabels,
  GanttChartOptions,
  GanttLink,
  GanttScale,
  GanttTask,
  GanttTaskChangeEvent,
}

function parseJsonArray<T>(raw: string | null): T[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed as T[] : []
  } catch {
    return []
  }
}

export class UmGanttChart extends HTMLElement {
  static observedAttributes = [
    'tasks', 'links', 'scale', 'default-scale', 'today',
    'locale', 'first-day-of-week', 'label', 'aria-label', 'read-only',
  ]

  private _tasks: readonly GanttTask[] = []
  private _links: readonly GanttLink[] = []
  private _scale: GanttScale | undefined
  private _labels: Partial<GanttChartLabels> | undefined
  private _stopI18n: (() => void) | undefined
  private _root: HTMLElement | undefined
  private _controller: GanttChartController | undefined

  get tasks(): readonly GanttTask[] { return this._tasks }
  set tasks(value: readonly GanttTask[]) { this._tasks = [...(value ?? [])]; this._controller?.sync() }

  get links(): readonly GanttLink[] { return this._links }
  set links(value: readonly GanttLink[]) { this._links = [...(value ?? [])]; this._controller?.sync() }

  get scale(): GanttScale | undefined { return this._scale ?? this.readScaleAttr('scale') }
  set scale(value: GanttScale | undefined) { this._scale = value; this._controller?.sync() }

  get labels(): Partial<GanttChartLabels> | undefined { return this._labels }
  set labels(value: Partial<GanttChartLabels> | undefined) { this._labels = value; this._controller?.sync() }

  get readOnly(): boolean { return this.hasAttribute('read-only') }
  set readOnly(value: boolean) { this.toggleAttribute('read-only', Boolean(value)) }

  connectedCallback() {
    if (!this._root) {
      for (const prop of ['tasks', 'links', 'scale', 'labels', 'readOnly'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, prop)
        if (!own) continue
        delete (this as Record<string, unknown>)[prop]
        Object.assign(this, { [prop]: own.value })
      }
      this._root = document.createElement('section')
      this._root.className = 'gantt-chart'
      this.replaceChildren(this._root)
      this._controller = new GanttChartController(this._root, () => this.options())
    }
    this.syncHostAttrs()
    this._controller!.connect()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._controller?.sync())
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._controller?.disconnect()
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    if (oldValue === newValue) return
    if (name === 'tasks') this._tasks = parseJsonArray<GanttTask>(newValue)
    else if (name === 'links') this._links = parseJsonArray<GanttLink>(newValue)
    this.syncHostAttrs()
    this._controller?.sync()
  }

  private syncHostAttrs() {
    if (!this._root) return
    const label = this.getAttribute('aria-label') ?? this.getAttribute('label')
    if (label) this._root.setAttribute('aria-label', label)
    else this._root.removeAttribute('aria-label')
  }

  private readScaleAttr(name: string): GanttScale | undefined {
    const val = this.getAttribute(name)
    return val === 'day' || val === 'week' || val === 'month' ? val : undefined
  }

  private emit<T>(name: string, detail: T) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private options(): GanttChartOptions {
    return {
      tasks: this._tasks,
      links: this._links,
      scale: this.scale,
      defaultScale: this.readScaleAttr('default-scale'),
      today: this.getAttribute('today') ?? undefined,
      locale: this.getAttribute('locale') ?? undefined,
      firstDayOfWeek: (this.getAttribute('first-day-of-week') as DayOfWeek | null) ?? undefined,
      label: this.getAttribute('aria-label') ?? this.getAttribute('label') ?? undefined,
      readOnly: this.readOnly,
      labels: this._labels,
      i18n: getElementI18n(this),
      onScaleChange: scale => this.emit('um-scale-change', { scale }),
      onSelectTask: task => this.emit('um-select-task', { task }),
      onTaskChange: change => this.emit('um-task-change', change),
    }
  }
}
