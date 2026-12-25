import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { inlineArrowStep } from './direction.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import { view } from './element-view.js'
import type { ViewContent, ViewElement } from './element-view.js'
import { eventElement, isPlainKey, ViewController } from './element-view-controller.js'

export type SeatStatus = 'available' | 'occupied' | 'reserved' | 'disabled'
export type SeatMapMode = 'seats' | 'floor-plan'
export type SeatMapSelectionMode = 'single' | 'multiple' | 'none'

export interface SeatMapItem {
  id: string
  label: string
  section?: string
  row?: string
  /** Grid column (seats mode) or X unit (floor-plan mode). */
  x: number
  /** Grid row (seats mode) or Y unit (floor-plan mode). */
  y: number
  /** Width in grid units (defaults to 1). */
  width?: number
  /** Height in grid units (defaults to 1). */
  height?: number
  status?: SeatStatus
  category?: string
  price?: string
  accessible?: boolean
  /** More about the place. Part of its name and tooltip. */
  description?: string
}

export interface SeatMapZone {
  id: string
  label: string
  x: number
  y: number
  width: number
  height: number
  kind?: 'stage' | 'room' | 'zone' | 'corridor'
}

export interface SeatMapLabels {
  map: string
  empty: string
  stage: string
  zoomIn: string
  zoomOut: string
  zoomReset: string
  clearSelection: string
  available: string
  selected: string
  occupied: string
  reserved: string
  disabled: string
  accessible: string
  selectionCount: (count: number, max?: number) => string
  itemAriaLabel: (item: SeatMapItem, statusText: string, accessibleText: string) => string
  selectedAnnouncement: (label: string, count: number, max?: number) => string
  deselectedAnnouncement: (label: string, count: number) => string
  limitReachedAnnouncement: (max: number) => string
  zoomAnnouncement: (percent: number) => string
  /** Announced when a chosen place is no longer available. */
  removedAnnouncement: (label: string, count: number) => string
  /** Shown when a `required` map is submitted without a choice. */
  required: string
}

export interface SeatMapOptions {
  items: readonly SeatMapItem[]
  zones?: readonly SeatMapZone[]
  mode?: SeatMapMode
  label?: string
  stageLabel?: string
  selectionMode?: SeatMapSelectionMode
  selectedIds?: Iterable<string>
  defaultSelectedIds?: Iterable<string>
  maxSelected?: number
  name?: string
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  errorMessage?: string
  showLegend?: boolean
  showZoom?: boolean
  labels?: Partial<SeatMapLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
  /** Also called when a chosen place stops being available, with the choice that is left. */
  onSelectionChange?: (ids: string[], items: SeatMapItem[]) => void
  onItemAction?: (item: SeatMapItem) => void
}

export interface SeatMapIndex {
  map: Map<string, SeatMapItem>
  list: SeatMapItem[]
  minX: number
  minY: number
  maxX: number
  maxY: number
  counts: Record<SeatStatus, number>
}

const seatMapLabels = /* @__PURE__ */ labelTable<SeatMapLabels>(({ t }) => {
  const summary = (count: number, max?: number) => (max === undefined
    ? t('seatMap.selectedCount', '{count} selected', { count })
    : t('seatMap.selectedCountOfMax', '{count} of {max} selected', { count, max }))
  return {
    map: t('seatMap.map', 'Seat map'),
    empty: t('seatMap.empty', 'No seats or spaces defined'),
    stage: t('seatMap.stage', 'Stage'),
    zoomIn: t('seatMap.zoomIn', 'Zoom in'),
    zoomOut: t('seatMap.zoomOut', 'Zoom out'),
    zoomReset: t('seatMap.zoomReset', 'Reset zoom'),
    clearSelection: t('seatMap.clearSelection', 'Clear selection'),
    available: t('seatMap.available', 'Available'),
    selected: t('seatMap.selected', 'Selected'),
    occupied: t('seatMap.occupied', 'Occupied'),
    reserved: t('seatMap.reserved', 'Reserved'),
    disabled: t('seatMap.disabled', 'Unavailable'),
    accessible: t('seatMap.accessible', 'Wheelchair accessible'),
    selectionCount: summary,
    itemAriaLabel: (item, statusText, accessibleText) => [
      item.section,
      item.row ? t('seatMap.row', 'Row {row}', { row: item.row }) : undefined,
      item.label,
      item.category,
      item.price,
      accessibleText || undefined,
      item.description,
      statusText,
    ].filter(Boolean).join(', '),
    selectedAnnouncement: (label, count, max) => t('seatMap.selectedItem', '{label} selected. {summary}.', { label, summary: summary(count, max) }),
    deselectedAnnouncement: (label, count) => t('seatMap.deselectedItem', '{label} deselected. {summary}.', { label, summary: summary(count) }),
    limitReachedAnnouncement: max => t('seatMap.limitReachedAnnouncement', 'Maximum of {max} selections reached.', { max }),
    zoomAnnouncement: percent => t('seatMap.zoomAnnouncement', 'Zoom {percent}%', { percent }),
    removedAnnouncement: (label, count) => t('seatMap.removedItem', '{label} is no longer available and was removed. {summary}.', { label, summary: summary(count) }),
    required: t('seatMap.required', 'Choose at least one place.'),
  }
})

/** A state this version does not know must not be sold, so it counts as unavailable. */
const statusOf = ({ status = 'available' }: SeatMapItem): SeatStatus => status in STATUS_MARK ? status : 'disabled'

/** Marks tell the states apart without color. */
const STATUS_MARK: Record<SeatStatus, string> = { available: '', occupied: '×', reserved: '◐', disabled: '⊘' }

/** Build O(N) lookup & coordinate bounds for seats or floor-plan spaces. */
export function indexSeatMap(items: readonly SeatMapItem[], zones: readonly SeatMapZone[] = []): SeatMapIndex {
  const map = new Map<string, SeatMapItem>()
  const list: SeatMapItem[] = []
  const counts: Record<SeatStatus, number> = { available: 0, occupied: 0, reserved: 0, disabled: 0 }
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const item of items) {
    if (!item || !item.id || map.has(item.id)) continue
    if (!Number.isFinite(item.x) || !Number.isFinite(item.y)) continue
    map.set(item.id, item)
    list.push(item)
    counts[statusOf(item)]++
    const w = Math.max(1, item.width ?? 1)
    const h = Math.max(1, item.height ?? 1)
    if (item.x < minX) minX = item.x
    if (item.y < minY) minY = item.y
    if (item.x + w > maxX) maxX = item.x + w
    if (item.y + h > maxY) maxY = item.y + h
  }

  for (const zone of zones) {
    if (!zone || !Number.isFinite(zone.x) || !Number.isFinite(zone.y)) continue
    const w = Math.max(1, zone.width)
    const h = Math.max(1, zone.height)
    if (zone.x < minX) minX = zone.x
    if (zone.y < minY) minY = zone.y
    if (zone.x + w > maxX) maxX = zone.x + w
    if (zone.y + h > maxY) maxY = zone.y + h
  }

  if (list.length === 0 && zones.length === 0) {
    minX = 0
    minY = 0
    maxX = 1
    maxY = 1
  }

  return { map, list, minX, minY, maxX, maxY, counts }
}

/** Find the closest seat/space in the requested 2D direction for spatial keyboard navigation. */
export function findNearestSeat(
  items: readonly SeatMapItem[],
  currentId: string,
  direction: 'up' | 'down' | 'left' | 'right',
): SeatMapItem | undefined {
  const current = items.find(item => item.id === currentId)
  if (!current) return undefined
  const cx = current.x + (current.width ?? 1) / 2
  const cy = current.y + (current.height ?? 1) / 2

  let best: SeatMapItem | undefined
  let bestScore = Infinity

  for (const candidate of items) {
    if (candidate.id === currentId) continue
    const nx = candidate.x + (candidate.width ?? 1) / 2
    const ny = candidate.y + (candidate.height ?? 1) / 2
    const dx = nx - cx
    const dy = ny - cy

    let primary = 0
    let secondary = 0
    if (direction === 'right') {
      if (dx <= 0.01) continue
      primary = dx
      secondary = Math.abs(dy)
    } else if (direction === 'left') {
      if (dx >= -0.01) continue
      primary = -dx
      secondary = Math.abs(dy)
    } else if (direction === 'down') {
      if (dy <= 0.01) continue
      primary = dy
      secondary = Math.abs(dx)
    } else {
      if (dy >= -0.01) continue
      primary = -dy
      secondary = Math.abs(dx)
    }

    // Strongly favor aligned seats on the same row/column before jumping across lanes.
    const score = primary + secondary * 3
    if (score < bestScore) {
      bestScore = score
      best = candidate
    }
  }
  return best
}

const MIN_ZOOM = 60
const MAX_ZOOM = 200
const ZOOM_STEP = 20

/** Renders and manages a seat map or floor plan with native form values, inside the element of an adapter. */
export class SeatMapController extends ViewController<SeatMapOptions> {
  private index: SeatMapIndex = indexSeatMap([])
  private items: readonly SeatMapItem[] | undefined
  private zones: readonly SeatMapZone[] | undefined
  private ownSelected: readonly string[] | undefined
  private active: string | undefined
  private activePosition = 0
  /** Chosen places that stopped being available and that the owner was told about. */
  private readonly reported = new Set<string>()
  private zoom = 100
  private limitReached = false
  private missing = false

  private get labels(): SeatMapLabels { return seatMapLabels(this.options.labels, this.options.i18n) }
  private get mode(): SeatMapSelectionMode { return this.options.selectionMode ?? 'multiple' }
  private get interactive(): boolean { return !this.options.disabled && !this.options.readOnly }

  private isTaken(id: string): boolean {
    const item = this.index.map.get(id)
    return item !== undefined && statusOf(item) !== 'available'
  }
  private get wanted(): string[] { return [...new Set(this.options.selectedIds ?? this.ownSelected)] }
  /** The choice without places that are no longer available. Ids without an item stay, because items may load later. */
  private get selected(): string[] { return this.wanted.filter(id => !this.isTaken(id)) }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    root.addEventListener('click', event => this.click(event), { signal })
    root.addEventListener('keydown', event => this.keydown(event), { signal })
    // The browser focuses the hidden field that carries the error. The map is what the person can use.
    root.addEventListener('focusin', event => {
      if (event.target instanceof HTMLElement && event.target.classList.contains('seat-map-validity')) this.fallbackFocus()?.focus()
    }, { signal })
    connectFieldLifecycle(root, signal, {
      leave: () => {},
      noValidateChange: () => {},
      invalid: () => {
        this.missing = true
        this.render()
      },
      reset: () => {
        this.missing = false
        this.limitReached = false
        if (this.options.selectedIds === undefined) this.ownSelected = [...this.options.defaultSelectedIds ?? []]
        this.render()
      },
    })
  }

  /** The owner may have changed the places in place. */
  override sync(): void {
    this.items = undefined
    super.sync()
  }

  protected override prepare() {
    const { items, zones, defaultSelectedIds } = this.options
    if (items !== this.items || zones !== this.zones) {
      this.items = items
      this.zones = zones
      this.index = indexSeatMap(items ?? [], zones ?? [])
    }
    this.ownSelected ??= [...defaultSelectedIds ?? []]
    this.dropTaken()
    if (this.selected.length) this.missing = false
    const { list, map } = this.index
    if (this.active === undefined || !map.has(this.active)) this.active = list[Math.min(this.activePosition, list.length - 1)]?.id
    this.activePosition = Math.max(0, list.findIndex(item => item.id === this.active))
  }

  /** Someone else took a chosen place. It leaves the form at once, and the owner hears about it once. */
  private dropTaken() {
    const { wanted } = this
    const taken = wanted.filter(id => this.isTaken(id))
    for (const id of this.reported) if (!taken.includes(id)) this.reported.delete(id)
    if (!this.root || !taken.length) return
    const { selected } = this
    if (this.options.selectedIds === undefined) this.ownSelected = selected
    const news = taken.filter(id => !this.reported.has(id))
    if (!news.length) return
    for (const id of news) this.reported.add(id)
    this.announce(this.labels.removedAnnouncement(news.map(id => this.index.map.get(id)!.label).join(', '), selected.length))
    // The owner may be rendering right now.
    queueMicrotask(() => this.options.onSelectionChange?.(selected, this.itemsOf(selected)))
  }

  private itemsOf(ids: readonly string[]): SeatMapItem[] {
    return ids.map(id => this.index.map.get(id)).filter(item => item !== undefined)
  }

  protected override fallbackFocus(): HTMLElement | null {
    return this.active === undefined ? null : this.find('data-seat-id', this.active)
  }

  protected override render() {
    super.render()
    // The browser shows this text, so it has to be in the language of the page.
    this.root?.querySelector<HTMLInputElement>('.seat-map-validity')?.setCustomValidity(this.selected.length ? '' : this.labels.required)
  }

  private setZoom(next: number) {
    const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next))
    if (zoom === this.zoom) return
    this.zoom = zoom
    this.announce(this.labels.zoomAnnouncement(zoom))
    this.render()
  }

  private select(ids: string[], message: string) {
    const { options } = this
    const wanted = ids.join('\u001f')
    if (options.selectedIds === undefined) this.ownSelected = ids
    this.limitReached = false
    this.announceOnce(() => this.selected.join('\u001f') === wanted, message)
    // The form has the new value before the owner hears about it, because the owner may submit at once.
    this.render()
    options.onSelectionChange?.(ids, this.itemsOf(ids))
    this.render()
  }

  private press(id: string) {
    const { options, labels, mode, selected } = this
    const item = this.index.map.get(id)
    if (!item || !this.interactive || this.isTaken(id)) return
    options.onItemAction?.(item)
    if (mode === 'none') return
    if (selected.includes(id)) {
      const next = selected.filter(other => other !== id)
      this.select(next, labels.deselectedAnnouncement(item.label, next.length))
    } else if (mode === 'single') this.select([id], labels.selectedAnnouncement(item.label, 1, 1))
    else if (options.maxSelected !== undefined && selected.length >= options.maxSelected) {
      this.limitReached = true
      this.announce(labels.limitReachedAnnouncement(options.maxSelected))
      this.render()
    } else this.select([...selected, id], labels.selectedAnnouncement(item.label, selected.length + 1, options.maxSelected))
  }

  private click(event: MouseEvent) {
    const zoom = eventElement(event, 'data-seat-zoom')?.dataset.seatZoom
    if (zoom !== undefined) {
      this.setZoom(zoom === 'reset' ? 100 : this.zoom + (zoom === 'in' ? ZOOM_STEP : -ZOOM_STEP))
      return
    }
    if (eventElement(event, 'data-seat-clear')) {
      if (this.interactive) this.select([], this.labels.selectionCount(0, this.options.maxSelected))
      return
    }
    const id = eventElement(event, 'data-seat-id')?.dataset.seatId
    if (id === undefined) return
    this.focus(id)
    this.press(id)
  }

  private focus(id: string | undefined) {
    if (id === undefined) return
    this.active = id
    this.render()
    this.find('data-seat-id', id)?.focus()
  }

  private keydown(event: KeyboardEvent) {
    const id = eventElement(event, 'data-seat-id')?.dataset.seatId
    // Ctrl or Cmd with plus, minus, and zero zooms the page.
    if (id === undefined || !isPlainKey(event)) return
    const { list } = this.index
    const inline = inlineArrowStep(event.key, this.root!)
    const direction = event.key === 'ArrowUp' ? 'up' : event.key === 'ArrowDown' ? 'down' : inline === 1 ? 'right' : inline === -1 ? 'left' : undefined
    if (direction) this.focus(findNearestSeat(list, id, direction)?.id)
    else if (event.key === 'Home') this.focus(list[0]?.id)
    else if (event.key === 'End') this.focus(list.at(-1)?.id)
    else if (event.key === '+' || event.key === '=') this.setZoom(this.zoom + ZOOM_STEP)
    else if (event.key === '-') this.setZoom(this.zoom - ZOOM_STEP)
    else if (event.key === '0') this.setZoom(100)
    else return
    event.preventDefault()
  }

  private get error(): string | undefined { return this.options.errorMessage || (this.missing ? this.labels.required : undefined) }

  protected override rootAttributes() {
    const { options } = this
    return {
      ...this.rootName(options.label, this.labels.map),
      'data-invalid': this.error ? 'true' : undefined,
      'data-mode': options.mode ?? 'seats',
      'data-disabled': options.disabled ? 'true' : undefined,
      'data-read-only': options.readOnly ? 'true' : undefined,
    }
  }

  protected content(): ViewContent {
    const { options, labels, selected, index, error, mode, zoom, interactive } = this
    const errorId = this.idPrefix && `${this.idPrefix}-error`
    const tool = (action: string, name: string, text: string, atLimit = false) => view('button', {
      key: action,
      type: 'button',
      class: action === 'reset' ? 'seat-map-tool seat-map-zoom-label' : 'seat-map-tool',
      'aria-label': name,
      // Not `disabled`, because the button that reaches the limit has focus.
      'aria-disabled': atLimit ? 'true' : undefined,
      'data-seat-zoom': action,
    }, text)
    return [
      view('div', { class: 'seat-map-toolbar' },
        mode !== 'none' && view('span', { class: 'seat-map-selection-count' }, labels.selectionCount(selected.length, options.maxSelected)),
        this.limitReached && options.maxSelected !== undefined
          // The live region says the same.
          && view('span', { class: 'seat-map-limit', 'aria-hidden': 'true' }, labels.limitReachedAnnouncement(options.maxSelected)),
        view('div', { class: 'seat-map-controls' },
          (options.showZoom ?? true) && [
            tool('out', labels.zoomOut, '−', zoom <= MIN_ZOOM),
            tool('reset', labels.zoomReset, `${zoom}%`),
            tool('in', labels.zoomIn, '+', zoom >= MAX_ZOOM),
          ],
          interactive && mode !== 'none' && selected.length > 0
            && view('button', { key: 'clear', type: 'button', class: 'seat-map-tool', 'data-seat-clear': true }, labels.clearSelection))),
      (options.showLegend ?? true) && index.list.length > 0 && this.legend(labels),
      view('div', { class: 'seat-map-stage' }, index.list.length
        ? this.canvas(labels, new Set(selected), error ? errorId : undefined)
        : view('p', { class: 'seat-map-empty' }, labels.empty)),
      view('p', { class: 'seat-map-error', id: errorId, role: 'alert' }, error),
      options.required && interactive && mode !== 'none' && view('input', {
        class: 'seat-map-validity', type: 'text', required: true, tabindex: -1, 'aria-hidden': 'true', autocomplete: 'off', value: selected.join(','),
      }),
      view('div', { class: 'seat-map-form-inputs', hidden: true },
        Boolean(options.name) && !options.disabled && selected.map(id => view('input', { key: id, type: 'hidden', name: options.name, value: id }))),
      view('p', { class: 'seat-map-status', role: 'status', 'aria-live': 'polite' }, this.status),
    ]
  }

  private legend(labels: SeatMapLabels): ViewElement {
    const { list, counts } = this.index
    const entry = (kind: string, symbol: string, text: string) => view('li', { key: kind, class: 'seat-map-legend-item' },
      view('span', { class: 'seat-map-legend-swatch', 'data-status': kind, 'aria-hidden': 'true' }, symbol), view('span', {}, text))
    return view('ul', { class: 'seat-map-legend', role: 'list' },
      entry('available', '○', labels.available),
      this.mode !== 'none' && entry('selected', '✓', labels.selected),
      entry('occupied', STATUS_MARK.occupied, labels.occupied),
      entry('reserved', STATUS_MARK.reserved, labels.reserved),
      counts.disabled > 0 && entry('disabled', STATUS_MARK.disabled, labels.disabled),
      list.some(item => item.accessible) && entry('accessible', '♿', labels.accessible))
  }

  private canvas(labels: SeatMapLabels, selected: ReadonlySet<string>, describedBy: string | undefined): ViewElement {
    const { options } = this
    const { minX, minY, maxX, maxY, list } = this.index
    const unit = Math.round((options.mode === 'floor-plan' ? 48 : 40) * (this.zoom / 100))
    const size = (length: number | undefined) => Math.max(1, length ?? 1) * unit
    return view('div', { class: 'seat-map-viewport', role: 'group', ...this.name(options.label, labels.map), 'aria-describedby': describedBy },
      options.stageLabel && view('div', { class: 'seat-map-front' }, options.stageLabel),
      view('div', {
        class: 'seat-map-canvas',
        style: { 'inline-size': `${Math.ceil(maxX - minX) * unit}px`, 'block-size': `${Math.ceil(maxY - minY) * unit}px` },
      },
      options.zones?.filter(zone => zone && Number.isFinite(zone.x) && Number.isFinite(zone.y)).map(zone => view('div', {
        key: `zone-${zone.id}`,
        class: 'seat-map-zone',
        'data-kind': zone.kind ?? 'zone',
        style: {
          'inset-inline-start': `${(zone.x - minX) * unit}px`,
          'inset-block-start': `${(zone.y - minY) * unit}px`,
          'inline-size': `${size(zone.width)}px`,
          'block-size': `${size(zone.height)}px`,
        },
      }, view('span', { class: 'seat-map-zone-label' }, zone.label))),
      list.map(item => {
        const status = statusOf(item)
        const isSelected = selected.has(item.id)
        const text = labels.itemAriaLabel(item, isSelected ? labels.selected : labels[status], item.accessible ? labels.accessible : '')
        const mark = [isSelected ? '✓' : STATUS_MARK[status], item.accessible ? '♿' : ''].filter(Boolean).join(' ')
        return view('button', {
          key: `seat-${item.id}`,
          type: 'button',
          class: 'seat-map-item',
          tabindex: item.id === this.active ? 0 : -1,
          title: text,
          'aria-label': text,
          'aria-pressed': this.mode === 'none' ? undefined : isSelected,
          'aria-disabled': options.disabled || status !== 'available' ? 'true' : undefined,
          'data-seat-id': item.id,
          'data-status': isSelected ? 'selected' : status,
          'data-selected': isSelected,
          'data-accessible': Boolean(item.accessible),
          'data-category': item.category,
          style: {
            'inset-inline-start': `${(item.x - minX) * unit + 2}px`,
            'inset-block-start': `${(item.y - minY) * unit + 2}px`,
            'inline-size': `${Math.max(24, size(item.width) - 4)}px`,
            'block-size': `${Math.max(24, size(item.height) - 4)}px`,
          },
        },
        view('span', { class: 'seat-map-item-label' }, item.label),
        mark && view('span', { class: 'seat-map-item-mark', 'aria-hidden': 'true' }, mark))
      })))
  }
}
