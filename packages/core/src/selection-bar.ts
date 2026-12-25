import { xIcon } from './icons.js'
import { isTopOverlayLayer, pushOverlayLayer, removeOverlayLayer } from './overlay-queue.js'
import type { SemanticColor } from './types.js'

export interface SelectionBarAction {
  id: string
  label: string
  color?: SemanticColor
  disabled?: boolean
}

export interface SelectionBarOptions {
  /** Number of selected rows/items. The bar is visible when `count > 0` unless `open` overrides it. */
  count: number
  /** Total selectable count. When `count < total` and `onSelectAll` is provided, shows a "Select all" button. */
  total?: number
  open?: boolean
  placement?: 'bottom' | 'top' | 'inline'
  label?: string
  formatCount?: (count: number, total?: number) => string
  clearLabel?: string
  selectAllLabel?: string
  actions?: readonly SelectionBarAction[]
  dismissOnEscape?: boolean
  disableAnimation?: boolean
  onAction?: (id: string, action: SelectionBarAction) => void
  onClear?: () => void
  onSelectAll?: () => void
}

let nextSelectionBarId = 0

/**
 * Framework-free controller for a contextual bar showing actions for selected rows (item 591).
 */
export class SelectionBarController {
  private readonly id = `um-selection-bar-${++nextSelectionBarId}`
  private events: AbortController | undefined
  private wasOpen = false
  private lastCount = -1

  private summaryEl!: HTMLDivElement
  private countBadge!: HTMLSpanElement
  private countText!: HTMLSpanElement
  private selectAllBtn!: HTMLButtonElement
  private actionsList!: HTMLDivElement
  private clearBtn!: HTMLButtonElement
  private statusEl!: HTMLSpanElement

  constructor(
    readonly root: HTMLElement,
    private readOptions: () => SelectionBarOptions,
  ) {}

  private get doc(): Document { return this.root.ownerDocument }

  connect() {
    this.disconnect()
    this.events = new AbortController()
    const { signal } = this.events
    this.build()

    this.clearBtn.addEventListener('click', () => {
      this.readOptions().onClear?.()
    }, { signal })

    this.selectAllBtn.addEventListener('click', () => {
      this.readOptions().onSelectAll?.()
    }, { signal })

    this.actionsList.addEventListener('click', event => {
      const btn = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[data-selection-action]') : null
      if (!btn || btn.disabled) return
      const id = btn.dataset.selectionAction!
      const opts = this.readOptions()
      const action = opts.actions?.find(item => item.id === id)
      if (action && !action.disabled) opts.onAction?.(id, action)
    }, { signal })

    this.doc.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented || !this.wasOpen) return
      const opts = this.readOptions()
      if (opts.dismissOnEscape === false) return
      if (!isTopOverlayLayer(this.doc, this.id)) return
      event.preventDefault()
      opts.onClear?.()
    }, { signal })

    this.sync()
  }

  disconnect() {
    this.events?.abort()
    this.events = undefined
    removeOverlayLayer(this.doc, this.id)
    this.wasOpen = false
    this.lastCount = -1
  }

  sync() {
    if (!this.summaryEl) return
    const opts = this.readOptions()
    const count = Math.max(0, Math.floor(opts.count || 0))
    const open = opts.open !== undefined ? Boolean(opts.open) : count > 0
    const placement = opts.placement ?? 'bottom'

    this.root.setAttribute('role', 'region')
    this.root.setAttribute('aria-label', opts.label || 'Selection actions')
    this.root.dataset.placement = placement
    if (opts.disableAnimation) this.root.setAttribute('data-disable-animation', '')
    else this.root.removeAttribute('data-disable-animation')
    this.root.hidden = !open

    const formatted = opts.formatCount
      ? opts.formatCount(count, opts.total)
      : opts.total !== undefined
        ? `${count} of ${opts.total} selected`
        : `${count} selected`
    this.countBadge.textContent = String(count)
    this.countText.textContent = formatted

    const canSelectAll = opts.total !== undefined && count < opts.total && Boolean(opts.onSelectAll)
    this.selectAllBtn.hidden = !canSelectAll
    this.selectAllBtn.textContent = opts.selectAllLabel || 'Select all'

    this.clearBtn.setAttribute('aria-label', opts.clearLabel || 'Clear selection')
    this.clearBtn.title = opts.clearLabel || 'Clear selection'

    // Render data-driven actions (while preserving any consumer-slotted `.selection-bar-slot` siblings).
    const actions = opts.actions ?? []
    this.actionsList.hidden = actions.length === 0
    this.actionsList.replaceChildren(...actions.map(action => {
      const btn = this.doc.createElement('button')
      btn.type = 'button'
      btn.className = 'selection-bar-action'
      btn.dataset.selectionAction = action.id
      if (action.color) btn.dataset.color = action.color
      btn.disabled = Boolean(action.disabled)
      btn.textContent = action.label
      return btn
    }))

    if (open !== this.wasOpen) {
      this.wasOpen = open
      if (open) pushOverlayLayer(this.doc, { id: this.id, element: this.root, close: () => this.readOptions().onClear?.() })
      else removeOverlayLayer(this.doc, this.id)
    }

    if (open && count !== this.lastCount) {
      this.statusEl.textContent = formatted
    } else if (!open && this.lastCount > 0) {
      this.statusEl.textContent = ''
    }
    this.lastCount = count
  }

  private build() {
    this.root.querySelector('.selection-bar-chrome')?.remove()
    this.root.querySelector('.selection-bar-status')?.remove()
    const doc = this.doc

    const chrome = doc.createElement('div')
    chrome.className = 'selection-bar-chrome'

    this.summaryEl = doc.createElement('div')
    this.summaryEl.className = 'selection-bar-summary'

    this.countBadge = doc.createElement('span')
    this.countBadge.className = 'selection-bar-count'
    this.countBadge.setAttribute('aria-hidden', 'true')

    this.countText = doc.createElement('span')
    this.countText.className = 'selection-bar-label'

    this.selectAllBtn = doc.createElement('button')
    this.selectAllBtn.type = 'button'
    this.selectAllBtn.className = 'selection-bar-select-all'
    this.selectAllBtn.hidden = true

    this.summaryEl.append(this.countBadge, this.countText, this.selectAllBtn)

    this.actionsList = doc.createElement('div')
    this.actionsList.className = 'selection-bar-actions'
    this.actionsList.setAttribute('role', 'toolbar')

    this.clearBtn = doc.createElement('button')
    this.clearBtn.type = 'button'
    this.clearBtn.className = 'selection-bar-clear'
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke', 'currentColor')
    svg.setAttribute('stroke-width', '2')
    svg.setAttribute('stroke-linecap', 'round')
    const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', xIcon)
    svg.append(path)
    this.clearBtn.append(svg)

    this.statusEl = doc.createElement('span')
    this.statusEl.className = 'selection-bar-status'
    this.statusEl.setAttribute('role', 'status')

    chrome.append(this.summaryEl, this.actionsList)
    const slot = this.root.querySelector('.selection-bar-slot')
    if (slot) {
      this.root.insertBefore(chrome, slot)
      this.root.append(this.clearBtn, this.statusEl)
    } else {
      this.root.prepend(chrome)
      this.root.append(this.clearBtn, this.statusEl)
    }
  }
}
