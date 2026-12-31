import '@umstack/core/css/dropdown'
import '@umstack/core/css/resource-planner'
import { ResourcePlannerController } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import type {
  DayOfWeek,
  PlannerResource,
  ResourceAllocation,
  ResourceAllocationMoveEvent,
  ResourcePlannerLabels,
  ResourcePlannerOptions,
  ResourcePlannerView,
} from '@umstack/core'

export { moveResourceAllocation } from '@umstack/core'
export type {
  PlannerResource,
  ResourceAllocation,
  ResourceAllocationMoveEvent,
  ResourcePlannerLabels,
  ResourcePlannerOptions,
  ResourcePlannerView,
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

export class UmResourcePlanner extends HTMLElement {
  static observedAttributes = [
    'resources', 'allocations', 'view', 'default-view', 'date', 'default-date',
    'group', 'default-group', 'today', 'locale', 'time-zone', 'first-day-of-week',
    'start-hour', 'end-hour', 'step-minutes', 'label', 'aria-label', 'read-only',
  ]

  private _resources: readonly PlannerResource[] = []
  private _allocations: readonly ResourceAllocation[] = []
  private _view: ResourcePlannerView | undefined
  private _date: string | undefined
  private _group: string | undefined
  private _labels: Partial<ResourcePlannerLabels> | undefined
  private _stopI18n: (() => void) | undefined
  private _root: HTMLElement | undefined
  private _controller: ResourcePlannerController | undefined

  get resources(): readonly PlannerResource[] { return this._resources }
  set resources(value: readonly PlannerResource[]) { this._resources = [...(value ?? [])]; this._controller?.sync() }

  get allocations(): readonly ResourceAllocation[] { return this._allocations }
  set allocations(value: readonly ResourceAllocation[]) { this._allocations = [...(value ?? [])]; this._controller?.sync() }

  get view(): ResourcePlannerView | undefined { return this._view ?? this.readViewAttr('view') }
  set view(value: ResourcePlannerView | undefined) { this._view = value; this._controller?.sync() }

  get date(): string | undefined { return this._date ?? this.getAttribute('date') ?? undefined }
  set date(value: string | undefined) { this._date = value; this._controller?.sync() }

  get group(): string | undefined { return this._group ?? this.getAttribute('group') ?? undefined }
  set group(value: string | undefined) { this._group = value; this._controller?.sync() }

  get labels(): Partial<ResourcePlannerLabels> | undefined { return this._labels }
  set labels(value: Partial<ResourcePlannerLabels> | undefined) { this._labels = value; this._controller?.sync() }

  get readOnly(): boolean { return this.hasAttribute('read-only') }
  set readOnly(value: boolean) { this.toggleAttribute('read-only', Boolean(value)) }

  connectedCallback() {
    if (!this._root) {
      for (const prop of ['resources', 'allocations', 'view', 'date', 'group', 'labels', 'readOnly'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, prop)
        if (!own) continue
        delete (this as Record<string, unknown>)[prop]
        Object.assign(this, { [prop]: own.value })
      }
      this._root = document.createElement('section')
      this._root.className = 'resource-planner'
      this.replaceChildren(this._root)
      this._controller = new ResourcePlannerController(this._root, () => this.options())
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
    if (name === 'resources') this._resources = parseJsonArray<PlannerResource>(newValue)
    else if (name === 'allocations') this._allocations = parseJsonArray<ResourceAllocation>(newValue)
    this.syncHostAttrs()
    this._controller?.sync()
  }

  private syncHostAttrs() {
    if (!this._root) return
    const label = this.getAttribute('aria-label') ?? this.getAttribute('label')
    if (label) this._root.setAttribute('aria-label', label)
    else this._root.removeAttribute('aria-label')
  }

  private readViewAttr(name: string): ResourcePlannerView | undefined {
    const val = this.getAttribute(name)
    return val === 'day' || val === 'week' ? val : undefined
  }

  private readNumAttr(name: string): number | undefined {
    const val = this.getAttribute(name)
    if (val === null || val.trim() === '') return undefined
    const n = Number(val)
    return Number.isNaN(n) ? undefined : n
  }

  private emit<T>(name: string, detail: T) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }

  private options(): ResourcePlannerOptions {
    return {
      resources: this._resources,
      allocations: this._allocations,
      view: this.view,
      defaultView: this.readViewAttr('default-view'),
      date: this.date,
      defaultDate: this.getAttribute('default-date') ?? undefined,
      group: this.group,
      defaultGroup: this.getAttribute('default-group') ?? undefined,
      today: this.getAttribute('today') ?? undefined,
      locale: this.getAttribute('locale') ?? undefined,
      timeZone: this.getAttribute('time-zone') ?? undefined,
      firstDayOfWeek: (this.getAttribute('first-day-of-week') as DayOfWeek | null) ?? undefined,
      startHour: this.readNumAttr('start-hour'),
      endHour: this.readNumAttr('end-hour'),
      stepMinutes: this.readNumAttr('step-minutes'),
      label: this.getAttribute('aria-label') ?? this.getAttribute('label') ?? undefined,
      readOnly: this.readOnly,
      labels: this._labels,
      i18n: getElementI18n(this),
      onViewChange: view => this.emit('um-view-change', { view }),
      onDateChange: date => this.emit('um-date-change', { date }),
      onGroupChange: group => this.emit('um-group-change', { group }),
      onSelectAllocation: allocation => this.emit('um-select-allocation', { allocation }),
      onAllocationMove: move => this.emit('um-allocation-move', move),
    }
  }
}
