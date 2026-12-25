import { ActivityFeedController } from '@umstack/core'
import type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroupBy } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/activity-feed'

export type { ActivityEvent, ActivityFeedLabels, ActivityFeedOptions, ActivityGroup, ActivityGroupBy } from '@umstack/core'

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try { return JSON.parse(raw) as T } catch { return fallback }
}

const GROUP_MODES = new Set<ActivityGroupBy>(['none', 'type', 'actor', 'target', 'type-target', 'type-actor'])

/** Activity feed custom element that joins similar events (`<um-activity-feed>`). */
export class UmActivityFeed extends HTMLElement {
  static observedAttributes = [
    'items', 'label', 'aria-labelledby', 'group-by', 'group-window-ms', 'time-zone',
    'filterable', 'filter', 'default-filter', 'page-size', 'has-more', 'loading-more',
  ]

  private _items: readonly ActivityEvent[] = []
  private _filter: string | null | undefined
  private _expandedGroups: Iterable<string> | undefined
  private _defaultExpandedGroups: Iterable<string> | undefined
  private _typeLabels: Record<string, string> | undefined
  private _labels: Partial<ActivityFeedLabels> | undefined
  private stopI18n: (() => void) | undefined
  private root: HTMLElement | undefined
  private controller: ActivityFeedController | undefined

  get items(): readonly ActivityEvent[] { return this._items }
  set items(value: readonly ActivityEvent[]) { this._items = Array.isArray(value) ? value : []; this.patch() }
  get filter(): string | null | undefined { return this._filter }
  set filter(value: string | null | undefined) { this._filter = value; this.patch() }
  get expandedGroups(): Iterable<string> | undefined { return this._expandedGroups }
  set expandedGroups(value: Iterable<string> | undefined) { this._expandedGroups = value; this.patch() }
  get defaultExpandedGroups(): Iterable<string> | undefined { return this._defaultExpandedGroups }
  set defaultExpandedGroups(value: Iterable<string> | undefined) { this._defaultExpandedGroups = value; this.patch() }
  get typeLabels(): Record<string, string> | undefined { return this._typeLabels }
  set typeLabels(value: Record<string, string> | undefined) { this._typeLabels = value; this.patch() }
  get labels(): Partial<ActivityFeedLabels> | undefined { return this._labels }
  set labels(value: Partial<ActivityFeedLabels> | undefined) { this._labels = value; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['items', 'filter', 'expandedGroups', 'defaultExpandedGroups', 'typeLabels', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'activity-feed'
      this.append(this.root)
      this.controller = new ActivityFeedController(this.root, () => this.options())
    }
    this.patch()
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (old === value) return
    if (name === 'items') this._items = parseJson<ActivityEvent[]>(value, [])
    else if (name === 'filter') this._filter = value === null ? undefined : value
    this.patch()
  }

  private numberAttr(name: string): number | undefined {
    const raw = this.getAttribute(name)?.trim()
    if (!raw) return undefined
    const n = Number(raw)
    return Number.isFinite(n) ? n : undefined
  }

  private options(): ActivityFeedOptions {
    const groupBy = this.getAttribute('group-by')
    return {
      items: this._items,
      label: this.getAttribute('label') ?? undefined,
      groupBy: groupBy && GROUP_MODES.has(groupBy as ActivityGroupBy) ? groupBy as ActivityGroupBy : undefined,
      groupWindowMs: this.numberAttr('group-window-ms'),
      timeZone: this.getAttribute('time-zone') || undefined,
      filterable: this.hasAttribute('filterable'),
      filter: this._filter,
      defaultFilter: this.getAttribute('default-filter') ?? undefined,
      expandedGroups: this._expandedGroups,
      defaultExpandedGroups: this._defaultExpandedGroups,
      pageSize: this.numberAttr('page-size'),
      hasMore: this.hasAttribute('has-more'),
      loadingMore: this.hasAttribute('loading-more'),
      typeLabels: this._typeLabels,
      labels: this._labels,
      i18n: getElementI18n(this),
      onFilterChange: filter => this.emit('um-filter-change', { filter }),
      onExpandedGroupsChange: keys => this.emit('um-expanded-groups-change', { keys }),
      onLoadMore: () => this.emit('um-load-more', {}),
    }
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
  }

  private patch() {
    if (!this.root) return
    for (const [target, source] of [['aria-label', 'label'], ['aria-labelledby', 'aria-labelledby']] as const) {
      const value = this.getAttribute(source)
      if (value === null) this.root.removeAttribute(target)
      else this.root.setAttribute(target, value)
    }
    this.controller?.sync()
  }
}
