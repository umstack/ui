import { inlineArrowStep } from './direction.js'

export interface BottomNavItem {
  value: string
  label: string
  /** Real destination URL. Renders `<a href>` when set, otherwise `<button type="button">`. */
  href?: string
  /** Optional SVG path (`d`) rendered in a 24x24 viewBox. */
  icon?: string
  /** Optional badge text or number (e.g. 3 or "99+"). */
  badge?: string | number
  /** Screen-reader description for the badge. */
  badgeLabel?: string
  disabled?: boolean
}

export type BottomNavPosition = 'sticky' | 'fixed' | 'static'

export interface BottomNavOptions {
  items: readonly BottomNavItem[]
  /** Accessible name for the `<nav>` landmark. Defaults to "Bottom navigation". */
  label?: string
  /** Controlled active item value. */
  value?: string
  /** Initial active item value when uncontrolled. */
  defaultValue?: string
  /** Positioning mode. Defaults to "sticky". */
  position?: BottomNavPosition
  /** Called when an item is activated. Call `event.preventDefault()` on link items for SPA routing. */
  onSelect?: (value: string, item: BottomNavItem, event: Event) => void
}

const SAFE_URL = /^(?:https?:\/\/|\/(?!\/)|#|\?|\.\.?\/)/i

/** Allows http(s) and relative URLs while blocking javascript:/data:/vbscript: schemes. */
export function safeNavigationHref(href: string | undefined): string | undefined {
  if (!href) return undefined
  const trimmed = href.trim()
  if (!trimmed) return undefined
  if (SAFE_URL.test(trimmed)) return trimmed
  // Plain relative segment without a colon scheme (e.g. "courses/12")
  if (!trimmed.includes(':') && !trimmed.startsWith('//')) return trimmed
  return undefined
}

export function resolveBottomNavValue(
  items: readonly BottomNavItem[],
  controlled: string | undefined,
  internal: string | undefined,
): string | undefined {
  if (controlled !== undefined) return controlled
  if (internal !== undefined && items.some(item => item.value === internal && !item.disabled)) {
    return internal
  }
  return items.find(item => !item.disabled)?.value
}

/** Handles RTL-aware horizontal arrow / Home / End focus movement inside a BottomNav bar. */
export function handleBottomNavKeyDown(event: KeyboardEvent, root: HTMLElement): void {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return
  const target = (event.target as Element | null)?.closest<HTMLElement>('.bottom-nav-item')
  if (!target || !root.contains(target)) return

  const enabled = Array.from(root.querySelectorAll<HTMLElement>('.bottom-nav-item'))
    .filter(el => el.dataset.disabled !== 'true' && !(el as HTMLButtonElement).disabled)
  const index = enabled.indexOf(target)
  if (index < 0 || enabled.length <= 1) return

  const step = inlineArrowStep(event.key, target)
  let nextIndex: number | undefined
  if (step) nextIndex = (index + step + enabled.length) % enabled.length
  else if (event.key === 'Home') nextIndex = 0
  else if (event.key === 'End') nextIndex = enabled.length - 1

  if (nextIndex === undefined) return
  event.preventDefault()
  enabled[nextIndex]?.focus()
}
