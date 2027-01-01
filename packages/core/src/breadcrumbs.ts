import { acceptsSelection } from './activation.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'

export interface BreadcrumbsCollapseOptions {
  /** Maximum visible items before collapsing middle items into a menu. Disabled when undefined or < 2. */
  maxItems?: number
  /** Number of leading items to keep visible. Defaults to 1. */
  itemsBeforeCollapse?: number
  /** Number of trailing items to keep visible. Defaults to 2. */
  itemsAfterCollapse?: number
  /** Accessible name for the ellipsis menu button. Defaults to "Show hidden path items". */
  expandLabel?: string
  /** Accessible name for the hidden path menu. Defaults to "Hidden path". */
  collapsedMenuLabel?: string
  /** Texts of the page's locale provider. The labels above win over it. */
  i18n?: I18nContextValue
}

export interface BreadcrumbCollapsePlan {
  collapsed: boolean
  /** Zero-based indices of items hidden into the overflow menu. */
  hiddenIndices: number[]
  /** Index where the ellipsis button sits (immediately before the first hidden item). */
  insertBeforeIndex: number
}

const breadcrumbsLabels = /* @__PURE__ */ labelTable<Required<Pick<BreadcrumbsCollapseOptions, 'expandLabel' | 'collapsedMenuLabel'>>>(({ t }) => ({
  expandLabel: t('breadcrumbs.expandLabel', 'Show hidden path items'),
  collapsedMenuLabel: t('breadcrumbs.collapsedMenuLabel', 'Hidden path'),
}))

/** The English texts. Pass `i18n` to the component for the language of the page. */
export const defaultBreadcrumbsCollapseLabels = /* @__PURE__ */ breadcrumbsLabels()

/** Computes which middle breadcrumb items collapse into an overflow menu. */
export function computeBreadcrumbCollapse(
  total: number,
  options: BreadcrumbsCollapseOptions = {},
): BreadcrumbCollapsePlan {
  const maxItems = options.maxItems
  if (
    maxItems === undefined
    || !Number.isFinite(maxItems)
    || maxItems < 2
    || !Number.isFinite(total)
    || total <= maxItems
  ) {
    return { collapsed: false, hiddenIndices: [], insertBeforeIndex: -1 }
  }

  const maxSlots = Math.floor(maxItems)
  let before = options.itemsBeforeCollapse === undefined || !Number.isFinite(options.itemsBeforeCollapse)
    ? 1
    : Math.max(0, Math.floor(options.itemsBeforeCollapse))
  let after = options.itemsAfterCollapse === undefined || !Number.isFinite(options.itemsAfterCollapse)
    ? 2
    : Math.max(1, Math.floor(options.itemsAfterCollapse))

  // Reserve one visible slot for the ellipsis trigger when requested counts exceed maxItems.
  if (before + after >= total) {
    const budget = Math.max(1, maxSlots - 1)
    if (after >= budget) {
      before = 0
      after = Math.min(budget, total - 1)
    } else {
      before = Math.min(before, budget - after)
    }
  }

  const hiddenStart = before
  const hiddenEnd = total - after
  if (hiddenEnd <= hiddenStart) {
    return { collapsed: false, hiddenIndices: [], insertBeforeIndex: -1 }
  }

  const hiddenIndices: number[] = []
  for (let index = hiddenStart; index < hiddenEnd; index++) {
    hiddenIndices.push(index)
  }
  return { collapsed: true, hiddenIndices, insertBeforeIndex: hiddenStart }
}

interface HiddenBreadcrumbEntry {
  label: string
  href: string | null
  disabled: boolean
  /** The folded link itself: a choice in the menu clicks it, so handlers and routers on it still run. */
  link: HTMLAnchorElement | null
}

function readHiddenEntry(element: HTMLElement): HiddenBreadcrumbEntry {
  const link = element.matches('a.breadcrumb-link')
    ? (element as HTMLAnchorElement)
    : element.querySelector<HTMLAnchorElement>('a.breadcrumb-link')
  const disabled = element.dataset.disabled === 'true'
    || element.hasAttribute('disabled')
    || link?.getAttribute('aria-disabled') === 'true'
    || false

  if (link) {
    return {
      label: link.textContent?.trim() || '',
      href: disabled ? null : link.getAttribute('href'),
      disabled,
      link,
    }
  }

  const labelEl = element.querySelector<HTMLElement>(':scope > span:not(.breadcrumb-separator), :scope > li > span:not(.breadcrumb-separator)')
  const label = labelEl?.textContent?.trim() || element.textContent?.trim() || ''
  return { label, href: null, disabled, link: null }
}

function createChevronSvg(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'um-mirror-rtl')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('width', '1em')
  svg.setAttribute('height', '1em')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '2')
  const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline')
  polyline.setAttribute('points', '9 6 15 12 9 18')
  svg.appendChild(polyline)
  return svg
}

/**
 * Progressively collapses middle breadcrumb items into a keyboard-accessible overflow menu
 * of real links. Works identically across all adapters and cleans up completely on disconnect.
 */
export class BreadcrumbsCollapseController {
  private options: BreadcrumbsCollapseOptions
  private readonly list: HTMLOListElement
  private observer: MutationObserver | undefined
  private ellipsisItem: HTMLLIElement | undefined
  private trigger: HTMLButtonElement | undefined
  private menu: HTMLDivElement | undefined
  private open = false
  private readonly sources = new WeakMap<Element, HTMLAnchorElement>()
  private abort: AbortController | undefined

  constructor(list: HTMLOListElement, options: BreadcrumbsCollapseOptions = {}) {
    this.list = list
    this.options = { ...options }
  }

  connect(): void {
    if (this.abort) return
    this.abort = new AbortController()
    const { signal } = this.abort

    document.addEventListener('pointerdown', this.onOutsidePointerDown, { signal })
    document.addEventListener('keydown', this.onDocumentKeyDown, { signal })

    this.observer = new MutationObserver(records => {
      if (records.some(record => !this.ellipsisItem?.contains(record.target))) this.sync()
    })
    this.observer.observe(this.list, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: ['href', 'aria-disabled', 'data-disabled'],
    })
    this.sync()
  }

  update(options: BreadcrumbsCollapseOptions): void {
    this.options = { ...options }
    this.sync()
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
    this.observer?.disconnect()
    this.observer = undefined
    this.setOpen(false, false)
    this.restore()
  }

  sync(): void {
    const focused = document.activeElement
    const inEllipsis = this.ellipsisItem?.contains(focused) ?? false
    const items = this.sourceItems()
    const plan = computeBreadcrumbCollapse(items.length, this.options)
    if (plan.collapsed) {
      const hiddenSet = new Set(plan.hiddenIndices)
      const hiddenItems: HTMLElement[] = []
      items.forEach((item, index) => {
        if (hiddenSet.has(index)) {
          item.hidden = true
          item.dataset.breadcrumbCollapsed = 'true'
          hiddenItems.push(item)
        } else if (item.dataset.breadcrumbCollapsed === 'true') {
          item.hidden = false
          delete item.dataset.breadcrumbCollapsed
        }
      })

      this.ensureEllipsis(hiddenItems.map(readHiddenEntry))
      const anchor = items[plan.insertBeforeIndex]
      if (this.ellipsisItem && anchor && this.ellipsisItem.nextSibling !== anchor) {
        this.list.insertBefore(this.ellipsisItem, anchor)
      }
      if (hiddenItems.some(item => item.contains(focused)) || (inEllipsis && !focused?.isConnected)) this.trigger?.focus()
    } else {
      const unfolded = inEllipsis
        ? items.find(item => item.dataset.breadcrumbCollapsed === 'true')
        : undefined
      this.setOpen(false, false)
      this.restore(items)
      unfolded?.querySelector<HTMLElement>('a[href]')?.focus()
    }
    this.observer?.takeRecords()
  }

  private sourceItems(): HTMLElement[] {
    return Array.from(this.list.children).filter(
      (child): child is HTMLElement =>
        child instanceof HTMLElement
        && child !== this.ellipsisItem
        && child.dataset.breadcrumbEllipsis === undefined,
    )
  }

  private restore(items?: HTMLElement[]): void {
    const list = items ?? this.sourceItems()
    for (const item of list) {
      if (item.dataset.breadcrumbCollapsed === 'true') {
        item.hidden = false
        delete item.dataset.breadcrumbCollapsed
      }
    }
    this.ellipsisItem?.remove()
    this.ellipsisItem = undefined
    this.trigger = undefined
    this.menu = undefined
  }

  private ensureEllipsis(entries: HiddenBreadcrumbEntry[]): void {
    const texts = breadcrumbsLabels(undefined, this.options.i18n)
    const expandLabel = this.options.expandLabel ?? texts.expandLabel
    const menuLabel = this.options.collapsedMenuLabel ?? texts.collapsedMenuLabel

    if (!this.ellipsisItem) {
      const li = document.createElement('li')
      li.className = 'breadcrumb-item breadcrumb-ellipsis-item'
      li.dataset.breadcrumbEllipsis = ''

      const trigger = document.createElement('button')
      trigger.type = 'button'
      trigger.className = 'breadcrumb-ellipsis'
      trigger.setAttribute('aria-haspopup', 'menu')
      trigger.setAttribute('aria-expanded', 'false')
      trigger.textContent = '…'
      trigger.addEventListener('click', this.onTriggerClick)
      trigger.addEventListener('keydown', this.onTriggerKeyDown)

      const menu = document.createElement('div')
      menu.className = 'breadcrumb-overflow-menu'
      menu.setAttribute('role', 'menu')
      menu.hidden = true
      menu.addEventListener('keydown', this.onMenuKeyDown)
      menu.addEventListener('click', this.onMenuClick)

      const sep = document.createElement('span')
      sep.className = 'breadcrumb-separator'
      sep.setAttribute('aria-hidden', 'true')
      sep.appendChild(createChevronSvg())

      li.append(trigger, menu, sep)
      this.ellipsisItem = li
      this.trigger = trigger
      this.menu = menu
    }

    this.trigger!.setAttribute('aria-label', expandLabel)
    this.menu!.setAttribute('aria-label', menuLabel)

    const disabledAll = this.list.dataset.disabled === 'true'
    this.trigger!.disabled = disabledAll
    if (disabledAll) this.setOpen(false, false)

    // Items are kept across updates, so an open menu does not lose the focused one.
    const current = Array.from(this.menu!.children)
    const menuNodes = entries.map((entry, index) => {
      const linked = Boolean(entry.href) && !entry.disabled && !disabledAll
      const tag = linked ? 'a' : 'span'
      const old = current[index]
      const node = old?.localName === tag ? (old as HTMLElement) : document.createElement(tag)
      node.className = 'breadcrumb-overflow-item'
      node.setAttribute('role', 'menuitem')
      node.tabIndex = -1
      if (node.textContent !== entry.label) node.textContent = entry.label
      if (linked && entry.link) {
        node.setAttribute('href', entry.href!)
        this.sources.set(node, entry.link)
      } else {
        node.setAttribute('aria-disabled', 'true')
        node.dataset.disabled = 'true'
      }
      return node
    })
    if (menuNodes.length !== current.length || menuNodes.some((node, index) => node !== current[index])) {
      this.menu!.replaceChildren(...menuNodes)
    }
  }

  private menuItems(): HTMLElement[] {
    if (!this.menu) return []
    return Array.from(this.menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])'))
  }

  private setOpen(next: boolean, focusTrigger: boolean): void {
    if (this.open === next) return
    this.open = next
    if (this.trigger) this.trigger.setAttribute('aria-expanded', String(next))
    if (this.menu) {
      this.menu.hidden = !next
      if (next) this.menu.dataset.open = 'true'
      else delete this.menu.dataset.open
    }
    if (!next && focusTrigger) this.trigger?.focus()
  }

  private focusMenuItem(index: number): void {
    const items = this.menuItems()
    if (items.length === 0) return
    const target = items[((index % items.length) + items.length) % items.length]
    target?.focus()
  }

  private readonly onTriggerClick = (event: MouseEvent): void => {
    event.stopPropagation()
    const next = !this.open
    this.setOpen(next, false)
    if (next) this.focusMenuItem(0)
  }

  private readonly onTriggerKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      this.setOpen(true, false)
      this.focusMenuItem(0)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      this.setOpen(true, false)
      const items = this.menuItems()
      this.focusMenuItem(items.length - 1)
    } else if (event.key === 'Escape' && this.open) {
      event.preventDefault()
      this.setOpen(false, true)
    }
  }

  private readonly onMenuKeyDown = (event: KeyboardEvent): void => {
    const items = this.menuItems()
    const current = items.indexOf(document.activeElement as HTMLElement)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      this.focusMenuItem(current < 0 ? 0 : current + 1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      this.focusMenuItem(current < 0 ? items.length - 1 : current - 1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      this.focusMenuItem(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      this.focusMenuItem(items.length - 1)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      this.setOpen(false, true)
    } else if (event.key === 'Tab') {
      this.setOpen(false, false)
    }
  }

  private readonly onMenuClick = (event: MouseEvent): void => {
    const target = (event.target as Element | null)?.closest('[role="menuitem"]')
    const source = target ? this.sources.get(target) : undefined
    if (!source || target?.getAttribute('aria-disabled') === 'true') return
    if (!acceptsSelection(event)) {
      this.setOpen(false, true)
      return
    }
    event.preventDefault()
    event.stopPropagation()
    this.setOpen(false, true)
    source.click()
  }

  private readonly onOutsidePointerDown = (event: PointerEvent): void => {
    if (!this.open || !this.ellipsisItem) return
    if (event.target instanceof Node && this.ellipsisItem.contains(event.target)) return
    this.setOpen(false, false)
  }

  private readonly onDocumentKeyDown = (event: KeyboardEvent): void => {
    if (this.open && event.key === 'Escape' && !event.defaultPrevented) {
      event.preventDefault()
      this.setOpen(false, true)
    }
  }
}
