import { safeNavigationHref } from './bottom-nav.js'
import { inlineArrowStep } from './direction.js'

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
 * Manages wide-menu keyboard navigation (RTL-aware horizontal arrows across top-level triggers,
 * ArrowDown into open panel, Home/End, Escape with focus restoration) and outside-pointer dismissal.
 */
export class MegaMenuController {
  private readonly root: HTMLElement
  private readonly getOpenValue: () => string | null
  private readonly setOpenValue: (next: string | null) => void
  private abort: AbortController | undefined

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
    document.addEventListener('pointerdown', this.onOutsidePointerDown, { signal })
    document.addEventListener('keydown', this.onDocumentKeyDown, { signal })
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
  }

  private topControls(): HTMLElement[] {
    return Array.from(this.root.querySelectorAll<HTMLElement>('.mega-menu-trigger, .mega-menu-top-link'))
      .filter(el => el.dataset.disabled !== 'true' && !(el as HTMLButtonElement).disabled)
  }

  private focusTriggerFor(value: string): void {
    this.root.querySelector<HTMLElement>(`.mega-menu-trigger[data-value="${CSS.escape(value)}"]`)?.focus()
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null
    if (!target) return

    const top = target.closest<HTMLElement>('.mega-menu-trigger, .mega-menu-top-link')
    if (top && this.root.contains(top)) {
      const controls = this.topControls()
      const idx = controls.indexOf(top)
      const step = inlineArrowStep(event.key, top)
      if (step && idx >= 0) {
        event.preventDefault()
        const nextEl = controls[(idx + step + controls.length) % controls.length]
        nextEl?.focus()
        if (this.getOpenValue() !== null) {
          this.setOpenValue(nextEl?.classList.contains('mega-menu-trigger') ? (nextEl.dataset.value ?? null) : null)
        }
        return
      }
      if (event.key === 'Home') {
        event.preventDefault()
        controls[0]?.focus()
        return
      }
      if (event.key === 'End') {
        event.preventDefault()
        controls[controls.length - 1]?.focus()
        return
      }
      if (event.key === 'ArrowDown' && top.classList.contains('mega-menu-trigger')) {
        const val = top.dataset.value
        if (val) {
          event.preventDefault()
          this.setOpenValue(val)
          queueMicrotask(() => {
            const panel = this.root.querySelector<HTMLElement>(`.mega-menu-panel[data-value="${CSS.escape(val)}"]`)
            panel?.querySelector<HTMLElement>('a[href]')?.focus()
          })
        }
        return
      }
      if (event.key === 'Escape' && this.getOpenValue() !== null) {
        event.preventDefault()
        this.setOpenValue(null)
        return
      }
    }

    if (event.key === 'Escape' && this.getOpenValue() !== null) {
      const current = this.getOpenValue()!
      event.preventDefault()
      this.setOpenValue(null)
      this.focusTriggerFor(current)
    }
  }

  private readonly onOutsidePointerDown = (event: PointerEvent): void => {
    if (this.getOpenValue() === null) return
    if (event.target instanceof Node && this.root.contains(event.target)) return
    this.setOpenValue(null)
  }

  private readonly onDocumentKeyDown = (event: KeyboardEvent): void => {
    const current = this.getOpenValue()
    if (current !== null && event.key === 'Escape') {
      event.preventDefault()
      this.setOpenValue(null)
      this.focusTriggerFor(current)
    }
  }
}
