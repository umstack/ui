import { syncPopover } from './catalog-picker.js'
import { labelTable } from './i18n/labels.js'
import { pushOverlayLayer } from './overlay-stack.js'
import { SlotController, writeAttributes } from './slot-controller.js'
import type { SlotOptions } from './slot-controller.js'

export type HoverCardPlacement = 'top' | 'top-start' | 'top-end' | 'bottom' | 'bottom-start' | 'bottom-end'

export interface HoverCardLabels {
  /** Accessible name of the card. */
  card: string
}

export interface HoverCardOptions extends SlotOptions {
  open?: boolean
  defaultOpen?: boolean
  /** Where the card opens. It flips when there is no room. Defaults to `bottom`. */
  placement?: HoverCardPlacement
  /** Milliseconds the pointer or the focus has to stay before the card opens. Defaults to 500. */
  openDelay?: number
  /** Milliseconds before the card closes, so that the pointer can move into it. Defaults to 250. */
  closeDelay?: number
  disabled?: boolean
  /** Accessible name of the card, such as "About Olena Kovalenko". */
  label?: string
  labels?: Partial<HoverCardLabels>
  onOpenChange?: (open: boolean) => void
}

const hoverCardLabels = /* @__PURE__ */ labelTable<HoverCardLabels>(({ t }) => ({ card: t('hoverCard.card', 'Preview') }))

const focusable = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]'

/** A card that opens when the pointer or the keyboard focus rests on a link. A finger opens the link as usual. */
export class HoverCardController extends SlotController<HoverCardOptions> {
  private own: boolean | undefined
  private timer: ReturnType<typeof setTimeout> | undefined
  private hovered = false
  private leaveStack: (() => void) | undefined
  private described: Element | undefined

  private get isOpen(): boolean {
    const { open, defaultOpen, disabled } = this.options
    return !disabled && (open ?? this.own ?? defaultOpen ?? false)
  }
  private get trigger() { return this.part('hover-card-trigger') }
  private get panel() { return this.part('hover-card-panel') }

  protected rootAttributes() { return { 'data-open': this.isOpen } }

  protected updated() {
    const { panel, trigger, options, isOpen } = this
    if (!panel || !trigger) return
    const id = panel.id ||= `${this.idPrefix}-card`
    trigger.style.setProperty('anchor-name', `--${this.idPrefix}`)
    writeAttributes(panel, {
      role: 'group',
      'aria-label': options.label ?? hoverCardLabels(options.labels, options.i18n).card,
      'data-placement': options.placement ?? 'bottom',
      style: { 'position-anchor': `--${this.idPrefix}` },
    })
    const target = options.disabled ? undefined : trigger.querySelector(focusable) ?? undefined
    if (target !== this.described) {
      this.described?.removeAttribute('aria-details')
      target?.setAttribute('aria-details', id)
      this.described = target
    }
    if (options.disabled) this.cancel()
    syncPopover(panel, isOpen)
    if (isOpen) this.leaveStack ??= pushOverlayLayer({ element: panel, close: () => this.dismiss() })
    else this.unstack()
  }

  protected listen(root: HTMLElement, signal: AbortSignal) {
    // The card is inside the root, so moving into it does not leave the root.
    root.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return
      this.hovered = true
      this.schedule(true)
    }, { signal })
    root.addEventListener('pointerleave', event => {
      if (event.pointerType === 'touch') return
      this.hovered = false
      if (!this.hasKeyboardFocus()) this.schedule(false)
    }, { signal })
    root.addEventListener('focusin', () => { if (this.hasKeyboardFocus()) this.schedule(true) }, { signal })
    root.addEventListener('focusout', event => {
      if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return
      if (!this.hovered) this.schedule(false)
    }, { signal })
    // A press follows the link. The card must not open over the next page.
    root.addEventListener('pointerdown', event => {
      if (event.target instanceof Node && this.trigger?.contains(event.target)) this.cancel()
    }, { signal })
    signal.addEventListener('abort', () => {
      this.cancel()
      this.unstack()
      this.hovered = false
      this.own = this.own === undefined ? undefined : false
      this.described?.removeAttribute('aria-details')
      this.described = undefined
    }, { once: true })
  }

  /** Focus after a mouse click is not a request to see the card. */
  private hasKeyboardFocus(): boolean {
    const focused = document.activeElement
    if (!focused || !this.root!.contains(focused)) return false
    return this.panel?.contains(focused) || focused.matches(':focus-visible')
  }

  private cancel() {
    clearTimeout(this.timer)
    this.timer = undefined
  }
  private unstack() {
    this.leaveStack?.()
    this.leaveStack = undefined
  }

  private schedule(open: boolean) {
    this.cancel()
    const { openDelay = 500, closeDelay = 250, disabled } = this.options
    if (disabled || open === this.isOpen) return
    this.timer = setTimeout(() => this.request(open), Math.max(0, open ? openDelay : closeDelay))
  }

  private dismiss() {
    this.cancel()
    // First, because focus would be lost together with the card.
    if (this.panel?.contains(document.activeElement)) this.trigger?.querySelector<HTMLElement>(focusable)?.focus()
    this.cancel()
    this.request(false)
  }

  private request(open: boolean) {
    if (open === this.isOpen) return
    if (this.options.open === undefined) this.own = open
    this.render()
    this.options.onOpenChange?.(open)
  }
}
