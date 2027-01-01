/** Small DOM steps shared by the overlay controllers that build their own content. */

/** Leave unchanged text alone: a live region would speak it again, and a selection inside it would be lost. */
export function setText(node: Element, text: string) {
  if (node.textContent !== text) node.textContent = text
}

/** Mark a button as busy without `disabled`, which would take focus away from the person who pressed it. */
export function setUnavailable(button: HTMLElement, unavailable: boolean, busy = false) {
  button.setAttribute('aria-disabled', String(unavailable))
  button.setAttribute('aria-busy', String(busy))
}

export function createButton(doc: Document, className: string): HTMLButtonElement {
  const button = doc.createElement('button')
  button.type = 'button'
  button.className = className
  return button
}

export function createStrokeIcon(doc: Document, ...paths: string[]): SVGSVGElement {
  const namespace = 'http://www.w3.org/2000/svg'
  const icon = doc.createElementNS(namespace, 'svg')
  const attributes = {
    'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  }
  for (const [name, value] of Object.entries(attributes)) icon.setAttribute(name, value)
  icon.append(...paths.map(d => {
    const path = doc.createElementNS(namespace, 'path')
    path.setAttribute('d', d)
    return path
  }))
  return icon
}

/** Open a panel in the top layer, or in place where the browser has no popovers. */
export function showPanel(panel: HTMLElement) {
  panel.hidden = false
  panel.dataset.open = 'true'
  if (typeof panel.showPopover !== 'function') return
  panel.setAttribute('popover', 'manual')
  if (panel.isConnected) panel.showPopover()
}

export function hidePanel(panel: HTMLElement) {
  if (panel.hidden) return
  if (typeof panel.hidePopover === 'function') panel.hidePopover()
  panel.hidden = true
  delete panel.dataset.open
}

/** Moves focus to the first of these elements that can take it, when the closing part would otherwise lose it. */
export function returnFocus(part: HTMLElement, ...targets: (HTMLElement | undefined)[]) {
  const doc = part.ownerDocument
  if (doc.activeElement !== doc.body && !part.contains(doc.activeElement)) return
  targets.find(target => target?.isConnected && target !== doc.body)?.focus({ preventScroll: true })
}

/** Remembers where focus was before it moved into a bar. */
export class FocusOrigin {
  element: HTMLElement | undefined

  constructor(root: HTMLElement, signal: AbortSignal) {
    root.addEventListener('focusin', event => {
      const from = event.relatedTarget
      if (from instanceof HTMLElement && !root.contains(from)) this.element = from
    }, { signal })
  }
}

/** Builds children again only when their content changed, and keeps focus on the one with the same `data-focus-key`. */
export class KeyedContent {
  private signature: string | undefined

  constructor(private readonly container: HTMLElement) {}

  /** Returns whether focus was inside and its element is gone. */
  render(content: unknown, build: () => Iterable<Node>): boolean {
    const signature = JSON.stringify(content)
    if (signature === this.signature) return false
    this.signature = signature
    const { container } = this
    const active = container.ownerDocument.activeElement
    const focused = active instanceof HTMLElement && container.contains(active) ? active : undefined
    const key = focused?.closest<HTMLElement>('[data-focus-key]')?.dataset.focusKey
    container.replaceChildren(...build())
    if (!focused) return false
    const next = key === undefined ? undefined
      : [...container.querySelectorAll<HTMLElement>('[data-focus-key]')].find(node => node.dataset.focusKey === key)
    next?.focus({ preventScroll: true })
    return next === undefined
  }
}

export const isPromise = (value: unknown): value is Promise<unknown> =>
  typeof (value as Promise<unknown> | undefined)?.then === 'function'

/** One owner action at a time. A rejected promise becomes `failed`, which the part shows as text. */
export class PendingAction {
  pending = false
  failed = false
  private run = 0

  constructor(private readonly changed: () => void) {}

  start<T>(action: (() => T | Promise<T>) | undefined, done?: (result: T | undefined) => void) {
    if (this.pending) return
    this.failed = false
    const result = action?.()
    if (!isPromise(result)) {
      done?.(result)
      this.changed()
      return
    }
    const run = ++this.run
    const settle = (failed: boolean, value?: T) => {
      if (run !== this.run) return
      this.pending = false
      this.failed = failed
      if (!failed) done?.(value)
      this.changed()
    }
    this.pending = true
    this.changed()
    result.then(value => settle(false, value as T), () => settle(true))
  }

  /** Forget the action that runs now and the last failure. */
  reset() {
    this.run++
    this.pending = false
    this.failed = false
  }
}

/** Only addresses that open a page. `javascript:` and other schemes are dropped. */
export function safeHref(href: string | undefined): string | undefined {
  const trimmed = href?.trim()
  return trimmed && /^(https?:|\/|#|\?|\.\.?\/)/i.test(trimmed) ? trimmed : undefined
}
