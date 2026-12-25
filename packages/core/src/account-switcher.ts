import { Announcer } from './announcer.js'
import { safeNavigationHref } from './bottom-nav.js'
import { foldSearchText } from './search-text.js'

export interface AccountSwitcherItem {
  value: string
  name: string
  /** Secondary line such as email, plan, or role. */
  subtitle?: string
  /** Group heading (e.g. "Organizations" or "Accounts"). */
  group?: string
  badge?: string
  /** Safe image URL for the avatar. */
  avatar?: string
  /** Explicit initials fallback (auto-derived from name when omitted). */
  initials?: string
  /** Renders a real `<a href>` when set, otherwise `<button type="button">`. */
  href?: string
  disabled?: boolean
}

export interface AccountSwitcherAction {
  value: string
  label: string
  href?: string
  disabled?: boolean
}

export interface AccountSwitcherLabels {
  switcher: string
  search: string
  empty: string
  actions: string
  selected: (name: string) => string
}

export interface AccountSwitcherOptions {
  items: readonly AccountSwitcherItem[]
  /** Footer actions such as "Create organization" or "Account settings". */
  actions?: readonly AccountSwitcherAction[]
  /** Controlled selected item value. */
  value?: string
  /** Initial selected item value when uncontrolled. */
  defaultValue?: string
  /** Accessible name for the switcher trigger/menu. Defaults to "Switch organization or account". */
  label?: string
  /** Enables search input inside the menu. Defaults to automatic when items.length >= 6. */
  searchable?: boolean
  labels?: Partial<AccountSwitcherLabels>
  onSelect?: (value: string, item: AccountSwitcherItem, event?: Event) => void
  onAction?: (value: string, action: AccountSwitcherAction, event?: Event) => void
}

export const defaultAccountSwitcherLabels: AccountSwitcherLabels = {
  switcher: 'Switch organization or account',
  search: 'Filter organizations and accounts',
  empty: 'No matching accounts.',
  actions: 'Account actions',
  selected: name => `Switched to ${name}`,
}

export function resolveAccountSwitcherLabels(labels?: Partial<AccountSwitcherLabels>): AccountSwitcherLabels {
  return { ...defaultAccountSwitcherLabels, ...labels }
}

export function accountInitials(name: string, explicit?: string): string {
  if (explicit) return explicit.slice(0, 2).toUpperCase()
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase()
}

export interface AccountSwitcherGroup {
  name: string
  items: Array<{
    item: AccountSwitcherItem
    active: boolean
    disabled: boolean
    href: string | undefined
    initials: string
  }>
}

export interface AccountSwitcherView {
  activeItem: AccountSwitcherItem | undefined
  activeInitials: string
  showSearch: boolean
  groups: AccountSwitcherGroup[]
  actions: Array<{ action: AccountSwitcherAction; href: string | undefined; disabled: boolean }>
  totalMatches: number
  labels: AccountSwitcherLabels
}

export function resolveAccountSwitcherValue(
  items: readonly AccountSwitcherItem[],
  controlled: string | undefined,
  internal: string | undefined,
): string | undefined {
  if (controlled !== undefined) return controlled
  if (internal !== undefined && items.some(item => item.value === internal && !item.disabled)) return internal
  return items.find(item => !item.disabled)?.value ?? items[0]?.value
}

export function buildAccountSwitcherView(
  options: AccountSwitcherOptions,
  activeValue: string | undefined,
  query: string,
): AccountSwitcherView {
  const labels = resolveAccountSwitcherLabels(options.labels)
  const activeItem = options.items.find(item => item.value === activeValue) ?? options.items[0]
  const showSearch = options.searchable ?? options.items.length >= 6
  const folded = foldSearchText(query.trim())

  const filtered = folded
    ? options.items.filter(item => {
        const hay = foldSearchText(`${item.name} ${item.subtitle ?? ''} ${item.group ?? ''} ${item.badge ?? ''}`)
        return hay.includes(folded)
      })
    : options.items

  const groupMap = new Map<string, AccountSwitcherGroup>()
  for (const item of filtered) {
    const groupName = item.group ?? ''
    let group = groupMap.get(groupName)
    if (!group) {
      group = { name: groupName, items: [] }
      groupMap.set(groupName, group)
    }
    const disabled = Boolean(item.disabled)
    group.items.push({
      item,
      active: !disabled && item.value === activeValue,
      disabled,
      href: disabled ? undefined : safeNavigationHref(item.href),
      initials: accountInitials(item.name, item.initials),
    })
  }

  const actions = (options.actions ?? []).map(action => ({
    action,
    href: action.disabled ? undefined : safeNavigationHref(action.href),
    disabled: Boolean(action.disabled),
  }))

  return {
    activeItem,
    activeInitials: activeItem ? accountInitials(activeItem.name, activeItem.initials) : '?',
    showSearch,
    groups: Array.from(groupMap.values()),
    actions,
    totalMatches: filtered.length,
    labels,
  }
}

/**
 * Manages menu open/close, keyboard arrow movement, Escape focus restoration,
 * outside-pointer dismissal, and live announcements for AccountSwitcher.
 */
export class AccountSwitcherController {
  private readonly root: HTMLElement
  private readonly onOpenChange: (open: boolean) => void
  private readonly getLabels: () => AccountSwitcherLabels
  private readonly announcer = new Announcer()
  private abort: AbortController | undefined
  private open = false

  constructor(config: {
    root: HTMLElement
    onOpenChange: (open: boolean) => void
    getLabels: () => AccountSwitcherLabels
  }) {
    this.root = config.root
    this.onOpenChange = config.onOpenChange
    this.getLabels = config.getLabels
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
    this.announcer.dispose()
    this.open = false
  }

  setOpen(next: boolean, restoreFocus = false): void {
    if (this.open === next) return
    this.open = next
    this.onOpenChange(next)
    if (next) {
      queueMicrotask(() => {
        const search = this.root.querySelector<HTMLInputElement>('.account-switcher-search')
        if (search) search.focus()
        else this.focusItem(0)
      })
    } else if (restoreFocus) {
      this.root.querySelector<HTMLButtonElement>('.account-switcher-trigger')?.focus()
    }
  }

  announceSelection(name: string): void {
    this.announcer.announce(this.getLabels().selected(name))
  }

  private menuItems(): HTMLElement[] {
    const panel = this.root.querySelector<HTMLElement>('.account-switcher-panel')
    if (!panel) return []
    return Array.from(
      panel.querySelectorAll<HTMLElement>('[role="menuitemradio"]:not([aria-disabled="true"]), [role="menuitem"]:not([aria-disabled="true"])'),
    )
  }

  private focusItem(index: number): void {
    const items = this.menuItems()
    if (items.length === 0) return
    items[((index % items.length) + items.length) % items.length]?.focus()
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null
    if (!target) return

    if (target.closest('.account-switcher-trigger')) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        this.setOpen(true, false)
      } else if (event.key === 'Escape' && this.open) {
        event.preventDefault()
        this.setOpen(false, true)
      }
      return
    }

    if (target.closest('.account-switcher-panel')) {
      if (event.key === 'Escape') {
        event.preventDefault()
        this.setOpen(false, true)
        return
      }
      if (target.classList.contains('account-switcher-search')) {
        if (event.key === 'ArrowDown') {
          event.preventDefault()
          this.focusItem(0)
        }
        return
      }
      const items = this.menuItems()
      const current = items.indexOf(target.closest<HTMLElement>('[role="menuitemradio"], [role="menuitem"]')!)
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        this.focusItem(current < 0 ? 0 : current + 1)
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        this.focusItem(current < 0 ? items.length - 1 : current - 1)
      } else if (event.key === 'Home') {
        event.preventDefault()
        this.focusItem(0)
      } else if (event.key === 'End') {
        event.preventDefault()
        this.focusItem(items.length - 1)
      } else if (event.key === 'Tab') {
        this.setOpen(false, false)
      }
    }
  }

  private readonly onOutsidePointerDown = (event: PointerEvent): void => {
    if (!this.open) return
    if (event.target instanceof Node && this.root.contains(event.target)) return
    this.setOpen(false, false)
  }

  private readonly onDocumentKeyDown = (event: KeyboardEvent): void => {
    if (this.open && event.key === 'Escape') {
      event.preventDefault()
      this.setOpen(false, true)
    }
  }
}
