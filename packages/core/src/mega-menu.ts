import { acceptsSelection } from './activation.js'
import { safeNavigationHref } from './bottom-nav.js'
import { inlineArrowStep } from './direction.js'
import { focusLeaves, focusWhenShown } from './panel-focus.js'

export interface MegaMenuLink {
  label: string
  href: string
  description?: string
  badge?: string
  disabled?: boolean
}

export interface MegaMenuColumn {
  heading?: string
  links: readonly MegaMenuLink[]
}

export interface MegaMenuFeatured {
  title: string
  description?: string
  href: string
  cta?: string
}

export interface MegaMenuItem {
  value: string
  label: string
  /** Direct link when the item has no panel columns/featured card. */
  href?: string
  active?: boolean
  disabled?: boolean
  columns?: readonly MegaMenuColumn[]
  featured?: MegaMenuFeatured
  footerLinks?: readonly MegaMenuLink[]
}

export interface MegaMenuOptions {
  items: readonly MegaMenuItem[]
  /** Accessible name for the `<nav>` landmark. Defaults to "Main navigation". */
  label?: string
  /** Controlled open panel item value (or null when closed). */
  openValue?: string | null
  /** Initial open panel item value when uncontrolled. */
  defaultOpenValue?: string | null
  /** Called whenever a panel opens or closes. */
  onOpenValueChange?: (value: string | null) => void
  /** Called when a link inside the menu is clicked. */
  onNavigate?: (href: string, event: Event) => void
}

export function megaMenuHasPanel(item: MegaMenuItem): boolean {
  return Boolean((item.columns && item.columns.length > 0) || item.featured)
}

export function resolveMegaMenuHref(href: string | undefined, disabled?: boolean): string | undefined {
  if (disabled) return undefined
  return safeNavigationHref(href)
}

/**
 * Keyboard and dismissal of the wide menu: RTL-aware arrows, Home and End across the bar, ArrowDown into
 * a panel, and closing on Escape, an outside press, a followed link, or focus that moves on.
 * The panels are disclosures of ordinary links, so Tab walks through them.
 */
export class MegaMenuController {
  private readonly root: HTMLElement
  private readonly getOpenValue: () => string | null
  private readonly setOpenValue: (next: string | null) => void
  private abort: AbortController | undefined
  private cancelFocus: (() => void) | undefined

  constructor(config: {
    root: HTMLElement
    getOpenValue: () => string | null
    setOpenValue: (next: string | null) => void
  }) {
    this.root = config.root
    this.getOpenValue = config.getOpenValue
    this.setOpenValue = config.setOpenValue
  }

  connect(): void {
    if (this.abort) return
    this.abort = new AbortController()
    const { signal } = this.abort
    this.root.addEventListener('keydown', this.onKeyDown, { signal })
    // Before the link's own handler closes the panel, which would drop its focus to the page.
    this.root.addEventListener('click', this.onClickCapture, { capture: true, signal })
    this.root.addEventListener('focusout', this.onFocusOut, { signal })
    document.addEventListener('pointerdown', this.onOutsidePointerDown, { signal })
    document.addEventListener('keydown', this.onDocumentKeyDown, { signal })
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
    this.cancelFocus?.()
  }

  private topControls(): HTMLElement[] {
    return Array.from(this.root.querySelectorAll<HTMLElement>('.mega-menu-trigger, .mega-menu-top-link'))
      .filter(el => el.dataset.disabled !== 'true' && !(el as HTMLButtonElement).disabled)
  }

  private panelFor(value: string): HTMLElement | null {
    return this.root.querySelector<HTMLElement>(`.mega-menu-panel[data-value="${CSS.escape(value)}"]`)
  }

  /** Give focus back to the button of a closing panel, unless the user is somewhere else already. */
  private focusTriggerFor(value: string): void {
    const active = document.activeElement
    if (active && active !== document.body && !this.panelFor(value)?.contains(active)) return
    this.root.querySelector<HTMLElement>(`.mega-menu-trigger[data-value="${CSS.escape(value)}"]`)?.focus({ preventScroll: true })
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    const top = (event.target as Element | null)?.closest<HTMLElement>('.mega-menu-trigger, .mega-menu-top-link')
    if (!top) return

    if (event.key === 'ArrowDown') {
      const { value } = top.dataset
      const panel = top.classList.contains('mega-menu-trigger') && value ? this.panelFor(value) : null
      if (!panel) return
      event.preventDefault()
      this.cancelFocus?.()
      this.setOpenValue(value!)
      this.cancelFocus = focusWhenShown(panel, () => panel.querySelector<HTMLElement>('a[href]')?.focus())
      return
    }

    const controls = this.topControls()
    const index = controls.indexOf(top)
    const step = inlineArrowStep(event.key, top)
    const target = step ? controls[(index + step + controls.length) % controls.length]
      : event.key === 'Home' ? controls[0]
      : event.key === 'End' ? controls.at(-1)
      : undefined
    if (!target || index < 0) return
    event.preventDefault()
    target.focus()
    // An open panel follows the arrows.
    if (step && this.getOpenValue() !== null) {
      this.setOpenValue(target.classList.contains('mega-menu-trigger') ? target.dataset.value ?? null : null)
    }
  }

  private readonly onClickCapture = (event: MouseEvent): void => {
    const link = (event.target as Element | null)?.closest<HTMLElement>('.mega-menu-panel a[href]')
    const value = link?.closest<HTMLElement>('.mega-menu-panel')?.dataset.value
    if (value && acceptsSelection(event)) this.focusTriggerFor(value)
  }

  private readonly onFocusOut = (event: FocusEvent): void => {
    if (this.getOpenValue() !== null && focusLeaves(this.root, event)) this.setOpenValue(null)
  }

  private readonly onOutsidePointerDown = (event: PointerEvent): void => {
    if (this.getOpenValue() === null) return
    if (event.target instanceof Node && this.root.contains(event.target)) return
    this.setOpenValue(null)
  }

  private readonly onDocumentKeyDown = (event: KeyboardEvent): void => {
    const current = this.getOpenValue()
    if (current === null || event.key !== 'Escape' || event.defaultPrevented) return
    event.preventDefault()
    this.focusTriggerFor(current)
    this.setOpenValue(null)
  }
}
