import { inlineArrowStep } from './direction.js'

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

const defaultLabels: SeatMapLabels = {
  map: 'Seat map',
  empty: 'No seats or spaces defined',
  stage: 'Stage',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomReset: 'Reset zoom',
  clearSelection: 'Clear selection',
  available: 'Available',
  selected: 'Selected',
  occupied: 'Occupied',
  reserved: 'Reserved',
  disabled: 'Unavailable',
  accessible: 'Wheelchair accessible',
  selectionCount: (count, max) => (max !== undefined ? `${count} of ${max} selected` : `${count} selected`),
  itemAriaLabel: (item, statusText, accessibleText) => [
    item.section,
    item.row ? `Row ${item.row}` : undefined,
    item.label,
    item.category,
    item.price,
    accessibleText || undefined,
    statusText,
  ].filter(Boolean).join(', '),
  selectedAnnouncement: (label, count, max) => `${label} selected. ${max !== undefined ? `${count} of ${max} selected.` : `${count} selected.`}`,
  deselectedAnnouncement: (label, count) => `${label} deselected. ${count} selected.`,
  limitReachedAnnouncement: max => `Maximum of ${max} selections reached.`,
  zoomAnnouncement: percent => `Zoom ${percent}%`,
}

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
    if (!item || typeof item.id !== 'string' || !item.id || map.has(item.id)) continue
    if (!Number.isFinite(item.x) || !Number.isFinite(item.y)) continue
    map.set(item.id, item)
    list.push(item)
    const status: SeatStatus = item.status ?? 'available'
    counts[status]++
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

/** Framework-independent controller rendering an accessible interactive seat map and 2D floor plan with native form participation. */
export class SeatMapController {
  private readonly root: HTMLElement
  private readonly readOptions: () => SeatMapOptions
  private connected = false
  private abort: AbortController | undefined
  private index: SeatMapIndex = indexSeatMap([], [])
  private lastItems: readonly SeatMapItem[] | undefined
  private lastZones: readonly SeatMapZone[] | undefined
  private internalSelected: string[] | undefined
  private initialDefaults: string[] = []
  private activeId: string | undefined
  private zoom = 100
  private announcement = ''

  private toolbarEl: HTMLDivElement | undefined
  private countEl: HTMLSpanElement | undefined
  private clearBtn: HTMLButtonElement | undefined
  private legendEl: HTMLUListElement | undefined
  private stageEl: HTMLDivElement | undefined
  private errorEl: HTMLParagraphElement | undefined
  private formInputsEl: HTMLDivElement | undefined
  private statusEl: HTMLParagraphElement | undefined
  private itemButtons = new Map<string, HTMLButtonElement>()

  constructor(root: HTMLElement, readOptions: () => SeatMapOptions) {
    this.root = root
    this.readOptions = readOptions
  }

  connect() {
    if (this.connected) return
    this.connected = true
    this.abort = new AbortController()
    const options = this.readOptions()
    this.initialDefaults = [...(options.defaultSelectedIds ?? [])]
    if (this.internalSelected === undefined) {
      this.internalSelected = [...this.initialDefaults]
    }
    this.buildShell()
    this.bindFormReset()
    this.sync()
  }

  disconnect() {
    if (!this.connected) return
    this.connected = false
    this.abort?.abort()
    this.abort = undefined
    this.itemButtons.clear()
  }

  sync() {
    if (!this.connected) return
    const options = this.readOptions()
    if (options.items !== this.lastItems || options.zones !== this.lastZones) {
      this.lastItems = options.items
      this.lastZones = options.zones
      this.index = indexSeatMap(options.items ?? [], options.zones ?? [])
    }
    this.render(options)
  }

  private labels(options: SeatMapOptions): SeatMapLabels {
    return options.labels ? { ...defaultLabels, ...options.labels } : defaultLabels
  }

  private currentSelected(options: SeatMapOptions): string[] {
    if (options.selectedIds !== undefined) return [...options.selectedIds]
    return [...(this.internalSelected ?? [])]
  }

  private bindFormReset() {
    const form = this.root.closest('form')
    if (!form) return
    form.addEventListener('reset', event => {
      queueMicrotask(() => {
        if (event.defaultPrevented || !this.connected) return
        const options = this.readOptions()
        if (options.selectedIds === undefined) {
          this.internalSelected = [...this.initialDefaults]
          this.syncFormInputs(options, this.internalSelected)
          this.render(options)
        }
      })
    }, { signal: this.abort!.signal })
  }

  private buildShell() {
    const signal = this.abort!.signal
    this.root.replaceChildren()

    const toolbar = document.createElement('div')
    toolbar.className = 'seat-map-toolbar'

    const count = document.createElement('span')
    count.className = 'seat-map-selection-count'

    const controls = document.createElement('div')
    controls.className = 'seat-map-controls'

    const zoomOut = document.createElement('button')
    zoomOut.type = 'button'
    zoomOut.className = 'seat-map-tool'
    zoomOut.dataset.seatZoom = 'out'
    zoomOut.textContent = '−'

    const zoomReset = document.createElement('button')
    zoomReset.type = 'button'
    zoomReset.className = 'seat-map-tool seat-map-zoom-label'
    zoomReset.dataset.seatZoom = 'reset'
    zoomReset.textContent = '100%'

    const zoomIn = document.createElement('button')
    zoomIn.type = 'button'
    zoomIn.className = 'seat-map-tool'
    zoomIn.dataset.seatZoom = 'in'
    zoomIn.textContent = '+'

    const clearBtn = document.createElement('button')
    clearBtn.type = 'button'
    clearBtn.className = 'seat-map-tool'
    clearBtn.dataset.seatClear = 'true'

    controls.append(zoomOut, zoomReset, zoomIn, clearBtn)
    toolbar.append(count, controls)
    toolbar.addEventListener('click', event => this.onToolbarClick(event), { signal })

    const legend = document.createElement('ul')
    legend.className = 'seat-map-legend'
    legend.setAttribute('role', 'list')

    const stage = document.createElement('div')
    stage.className = 'seat-map-stage'
    stage.addEventListener('click', event => this.onStageClick(event), { signal })
    stage.addEventListener('keydown', event => this.onStageKeyDown(event), { signal })

    const error = document.createElement('p')
    error.className = 'seat-map-error'
    error.setAttribute('role', 'alert')

    const formInputs = document.createElement('div')
    formInputs.className = 'seat-map-form-inputs'
    formInputs.hidden = true

    const status = document.createElement('p')
    status.className = 'seat-map-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    this.toolbarEl = toolbar
    this.countEl = count
    this.clearBtn = clearBtn
    this.legendEl = legend
    this.stageEl = stage
    this.errorEl = error
    this.formInputsEl = formInputs
    this.statusEl = status
    this.root.append(toolbar, legend, stage, error, formInputs, status)
  }

  private announce(message: string) {
    this.announcement = message
    if (this.statusEl) this.statusEl.textContent = message
  }

  private setZoom(next: number) {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next))
    if (clamped === this.zoom) return
    this.zoom = clamped
    const options = this.readOptions()
    this.announce(this.labels(options).zoomAnnouncement(this.zoom))
    this.render(options)
  }

  private onToolbarClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    if (!target) return
    const zoomBtn = target.closest<HTMLButtonElement>('[data-seat-zoom]')
    if (zoomBtn) {
      const action = zoomBtn.dataset.seatZoom
      if (action === 'in') this.setZoom(this.zoom + ZOOM_STEP)
      else if (action === 'out') this.setZoom(this.zoom - ZOOM_STEP)
      else this.setZoom(100)
      return
    }
    if (target.closest('[data-seat-clear]')) {
      const options = this.readOptions()
      if (options.disabled || options.readOnly) return
      if (options.selectedIds === undefined) this.internalSelected = []
      this.syncFormInputs(options, [])
      options.onSelectionChange?.([], [])
      this.render(options)
    }
  }

  private toggleItem(id: string) {
    const options = this.readOptions()
    const mode = options.selectionMode ?? 'multiple'
    const item = this.index.map.get(id)
    if (!item || options.disabled || options.readOnly) return
    const status: SeatStatus = item.status ?? 'available'
    if (status !== 'available') return

    options.onItemAction?.(item)
    if (mode === 'none') return

    const labels = this.labels(options)
    const current = this.currentSelected(options)
    const set = new Set(current)
    let next: string[]

    if (set.has(id)) {
      set.delete(id)
      next = [...set]
      this.announce(labels.deselectedAnnouncement(item.label, next.length))
    } else if (mode === 'single') {
      next = [id]
      this.announce(labels.selectedAnnouncement(item.label, 1, 1))
    } else {
      if (options.maxSelected !== undefined && set.size >= options.maxSelected) {
        this.announce(labels.limitReachedAnnouncement(options.maxSelected))
        return
      }
      set.add(id)
      next = [...set]
      this.announce(labels.selectedAnnouncement(item.label, next.length, options.maxSelected))
    }

    if (options.selectedIds === undefined) {
      this.internalSelected = next
    }
    this.syncFormInputs(options, options.selectedIds === undefined ? next : current)
    const selectedItems = next.map(key => this.index.map.get(key)).filter((v): v is SeatMapItem => Boolean(v))
    options.onSelectionChange?.(next, selectedItems)
    this.render(options)
    this.focusId(id)
  }

  private onStageClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    const btn = target?.closest<HTMLButtonElement>('[data-seat-id]')
    if (!btn) return
    const id = btn.dataset.seatId
    if (!id) return
    this.activeId = id
    this.toggleItem(id)
  }

  private onStageKeyDown(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null
    const btn = target?.closest<HTMLButtonElement>('[data-seat-id]')
    if (!btn) return
    const id = btn.dataset.seatId
    if (!id) return

    const inlineStep = inlineArrowStep(event.key, this.root)
    let direction: 'up' | 'down' | 'left' | 'right' | undefined
    if (event.key === 'ArrowUp') direction = 'up'
    else if (event.key === 'ArrowDown') direction = 'down'
    else if (inlineStep === 1) direction = 'right'
    else if (inlineStep === -1) direction = 'left'

    if (direction) {
      event.preventDefault()
      const next = findNearestSeat(this.index.list, id, direction)
      if (next) this.moveFocus(next.id)
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      const first = this.index.list[0]
      if (first) this.moveFocus(first.id)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      const last = this.index.list[this.index.list.length - 1]
      if (last) this.moveFocus(last.id)
      return
    }
    if (event.key === '+' || event.key === '=') {
      event.preventDefault()
      this.setZoom(this.zoom + ZOOM_STEP)
      return
    }
    if (event.key === '-') {
      event.preventDefault()
      this.setZoom(this.zoom - ZOOM_STEP)
      return
    }
    if (event.key === '0') {
      event.preventDefault()
      this.setZoom(100)
    }
  }

  private moveFocus(id: string) {
    this.activeId = id
    for (const [key, button] of this.itemButtons) {
      button.tabIndex = key === id ? 0 : -1
    }
    this.focusId(id)
  }

  private focusId(id: string) {
    const btn = this.itemButtons.get(id)
    if (btn && document.activeElement !== btn) btn.focus()
  }

  private syncFormInputs(options: SeatMapOptions, selected: readonly string[]) {
    const container = this.formInputsEl
    if (!container) return
    container.replaceChildren()
    if (!options.name || options.disabled) return
    for (const value of selected) {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = options.name
      input.value = value
      container.append(input)
    }
  }

  private render(options: SeatMapOptions) {
    const labels = this.labels(options)
    const mode: SeatMapMode = options.mode ?? 'seats'
    const selected = this.currentSelected(options)
    const selectedSet = new Set(selected)
    const showLegend = options.showLegend ?? true
    const showZoom = options.showZoom ?? true

    this.root.dataset.mode = mode
    if (options.disabled) this.root.dataset.disabled = 'true'
    else delete this.root.dataset.disabled
    if (options.readOnly) this.root.dataset.readOnly = 'true'
    else delete this.root.dataset.readOnly
    if (options.errorMessage) this.root.setAttribute('aria-invalid', 'true')
    else this.root.removeAttribute('aria-invalid')

    const ariaLabel = options.label ?? this.root.getAttribute('aria-label') ?? labels.map
    if (!this.root.hasAttribute('aria-labelledby')) {
      this.root.setAttribute('aria-label', ariaLabel)
    }

    this.syncFormInputs(options, selected)

    if (this.countEl) {
      this.countEl.textContent = labels.selectionCount(selected.length, options.maxSelected)
    }
    if (this.toolbarEl) {
      const zoomBtns = this.toolbarEl.querySelectorAll<HTMLButtonElement>('[data-seat-zoom]')
      zoomBtns.forEach(btn => {
        btn.hidden = !showZoom
        if (btn.dataset.seatZoom === 'in') {
          btn.setAttribute('aria-label', labels.zoomIn)
          btn.disabled = this.zoom >= MAX_ZOOM
        } else if (btn.dataset.seatZoom === 'out') {
          btn.setAttribute('aria-label', labels.zoomOut)
          btn.disabled = this.zoom <= MIN_ZOOM
        } else {
          btn.setAttribute('aria-label', labels.zoomReset)
          btn.textContent = `${this.zoom}%`
        }
      })
    }
    if (this.clearBtn) {
      this.clearBtn.textContent = labels.clearSelection
      this.clearBtn.hidden = selected.length === 0 || Boolean(options.disabled || options.readOnly)
    }

    const legendEl = this.legendEl!
    legendEl.replaceChildren()
    legendEl.hidden = !showLegend || this.index.list.length === 0
    if (!legendEl.hidden) {
      const entries: [string, string, string][] = [
        ['available', '○', labels.available],
        ['selected', '✓', labels.selected],
        ['occupied', '×', labels.occupied],
        ['reserved', '◐', labels.reserved],
      ]
      if (this.index.list.some(item => item.accessible)) {
        entries.push(['accessible', '♿', labels.accessible])
      }
      for (const [kind, symbol, text] of entries) {
        const li = document.createElement('li')
        li.className = 'seat-map-legend-item'
        const swatch = document.createElement('span')
        swatch.className = 'seat-map-legend-swatch'
        swatch.dataset.status = kind
        swatch.setAttribute('aria-hidden', 'true')
        swatch.textContent = symbol
        const labelSpan = document.createElement('span')
        labelSpan.textContent = text
        li.append(swatch, labelSpan)
        legendEl.append(li)
      }
    }

    const stageEl = this.stageEl!
    const focusedId = (document.activeElement as HTMLElement | null)?.closest?.<HTMLElement>('[data-seat-id]')?.dataset.seatId
    this.itemButtons.clear()
    stageEl.replaceChildren()

    if (this.index.list.length === 0) {
      const empty = document.createElement('p')
      empty.className = 'seat-map-empty'
      empty.textContent = labels.empty
      stageEl.append(empty)
    } else {
      if (!this.activeId || !this.index.map.has(this.activeId)) {
        this.activeId = this.index.list[0]?.id
      }

      const viewport = document.createElement('div')
      viewport.className = 'seat-map-viewport'
      viewport.setAttribute('role', 'group')
      viewport.setAttribute('aria-label', ariaLabel)

      if (options.stageLabel) {
        const front = document.createElement('div')
        front.className = 'seat-map-front'
        front.textContent = options.stageLabel
        viewport.append(front)
      }

      const unitPx = Math.round((mode === 'floor-plan' ? 48 : 40) * (this.zoom / 100))
      const cols = Math.max(1, Math.ceil(this.index.maxX - this.index.minX))
      const rowsCount = Math.max(1, Math.ceil(this.index.maxY - this.index.minY))

      const canvas = document.createElement('div')
      canvas.className = 'seat-map-canvas'
      canvas.style.inlineSize = `${cols * unitPx}px`
      canvas.style.blockSize = `${rowsCount * unitPx}px`

      for (const zone of options.zones ?? []) {
        const z = document.createElement('div')
        z.className = 'seat-map-zone'
        z.dataset.kind = zone.kind ?? 'zone'
        z.style.insetInlineStart = `${(zone.x - this.index.minX) * unitPx}px`
        z.style.insetBlockStart = `${(zone.y - this.index.minY) * unitPx}px`
        z.style.inlineSize = `${Math.max(1, zone.width) * unitPx}px`
        z.style.blockSize = `${Math.max(1, zone.height) * unitPx}px`
        const zLabel = document.createElement('span')
        zLabel.className = 'seat-map-zone-label'
        zLabel.textContent = zone.label
        z.append(zLabel)
        canvas.append(z)
      }

      for (const item of this.index.list) {
        const status: SeatStatus = item.status ?? 'available'
        const isSelected = selectedSet.has(item.id)
        const isUnavailable = status !== 'available'
        const isDisabled = Boolean(options.disabled || isUnavailable)

        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'seat-map-item'
        btn.dataset.seatId = item.id
        btn.dataset.status = isSelected ? 'selected' : status
        if (isSelected) btn.dataset.selected = 'true'
        if (item.accessible) btn.dataset.accessible = 'true'
        if (item.category) btn.dataset.category = item.category
        btn.tabIndex = item.id === this.activeId ? 0 : -1
        btn.setAttribute('aria-pressed', String(isSelected))
        if (isDisabled) btn.setAttribute('aria-disabled', 'true')

        const statusText = isSelected ? labels.selected : labels[status]
        const accessibleText = item.accessible ? labels.accessible : ''
        btn.setAttribute('aria-label', labels.itemAriaLabel(item, statusText, accessibleText))
        btn.title = labels.itemAriaLabel(item, statusText, accessibleText)

        btn.style.insetInlineStart = `${(item.x - this.index.minX) * unitPx + 2}px`
        btn.style.insetBlockStart = `${(item.y - this.index.minY) * unitPx + 2}px`
        btn.style.inlineSize = `${Math.max(24, Math.max(1, item.width ?? 1) * unitPx - 4)}px`
        btn.style.blockSize = `${Math.max(24, Math.max(1, item.height ?? 1) * unitPx - 4)}px`

        const labelSpan = document.createElement('span')
        labelSpan.className = 'seat-map-item-label'
        labelSpan.textContent = item.label
        btn.append(labelSpan)

        if (item.accessible || isSelected || status === 'occupied' || status === 'reserved') {
          const mark = document.createElement('span')
          mark.className = 'seat-map-item-mark'
          mark.setAttribute('aria-hidden', 'true')
          mark.textContent = isSelected ? '✓' : status === 'occupied' ? '×' : status === 'reserved' ? '◐' : '♿'
          btn.append(mark)
        }

        this.itemButtons.set(item.id, btn)
        canvas.append(btn)
      }

      viewport.append(canvas)
      stageEl.append(viewport)
    }

    if (this.errorEl) {
      this.errorEl.textContent = options.errorMessage ?? ''
    }
    if (this.statusEl && this.statusEl.textContent !== this.announcement) {
      this.statusEl.textContent = this.announcement
    }
    if (focusedId && this.itemButtons.has(focusedId)) {
      this.focusId(focusedId)
    }
  }
}
