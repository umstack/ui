import { Announcer } from './announcer.js'
import { safeNavigationHref } from './bottom-nav.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { focusLeaves, focusWhenShown } from './panel-focus.js'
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
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
  onSelect?: (value: string, item: AccountSwitcherItem, event?: Event) => void
  onAction?: (value: string, action: AccountSwitcherAction, event?: Event) => void
}

const accountSwitcherLabels = /* @__PURE__ */ labelTable<AccountSwitcherLabels>(({ t }) => ({
  switcher: t('accountSwitcher.switcher', 'Switch organization or account'),
  search: t('accountSwitcher.search', 'Filter organizations and accounts'),
  empty: t('accountSwitcher.empty', 'No matching accounts.'),
  actions: t('accountSwitcher.actions', 'Account actions'),
  selected: name => t('accountSwitcher.selected', 'Switched to {name}', { name }),
}))

/** The English texts. Pass `i18n` to the component for the language of the page. */
export const defaultAccountSwitcherLabels: AccountSwitcherLabels = /* @__PURE__ */ accountSwitcherLabels()

export function resolveAccountSwitcherLabels(labels?: Partial<AccountSwitcherLabels>, i18n?: I18nContextValue): AccountSwitcherLabels {
  return accountSwitcherLabels(labels, i18n)
}

export function accountInitials(name: string, explicit?: string): string {
  // By characters: half of an emoji is not a letter.
  const start = (text: string, count: number) => [...text].slice(0, count).join('')
  if (explicit) return start(explicit, 2).toUpperCase()
  const [first, second] = name.trim().split(/\s+/).filter(Boolean)
  if (!first) return '?'
  return (second ? start(first, 1) + start(second, 1) : start(first, 2)).toUpperCase()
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
  /** What the button does, such as "Switch organization or account". Names the panel too. */
  switcherLabel: string
  /** Accessible name of the button: what it does, then the current account. */
  triggerLabel: string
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
  const labels = resolveAccountSwitcherLabels(options.labels, options.i18n)
  const activeItem = options.items.find(item => item.value === activeValue)
  const switcherLabel = options.label ?? labels.switcher
  const current = [activeItem?.name, activeItem?.subtitle].filter(Boolean).join(', ')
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
    switcherLabel,
    triggerLabel: current ? `${switcherLabel}: ${current}` : switcherLabel,
    showSearch,
    groups: Array.from(groupMap.values()),
    actions,
    totalMatches: filtered.length,
    labels,
  }
}

/**
 * Opens and closes the AccountSwitcher panel, a disclosure with a search field, links and buttons.
 * Moves focus in and back, adds arrow keys to the natural tab order, and announces the results.
 */
export class AccountSwitcherController {
  private readonly root: HTMLElement
  private readonly onOpenChange: (open: boolean) => void
  private readonly getLabels: () => AccountSwitcherLabels
  private readonly announcer = new Announcer()
  private abort: AbortController | undefined
  private results: MutationObserver | undefined
  private cancelFocus: (() => void) | undefined
  private open = false
  private wasEmpty = false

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
    this.root.addEventListener('focusout', this.onFocusOut, { signal })
    document.addEventListener('pointerdown', this.onOutsidePointerDown, { signal })
    document.addEventListener('keydown', this.onDocumentKeyDown, { signal })
    if (this.panel) {
      this.results = new MutationObserver(() => this.announceEmpty())
      this.results.observe(this.panel, { childList: true, subtree: true })
    }
  }

  disconnect(): void {
    this.abort?.abort()
    this.abort = undefined
    this.results?.disconnect()
    this.cancelFocus?.()
    this.announcer.dispose()
    this.open = false
  }

  /** Focus returns to the button when it is inside the closing panel, or always with `restoreFocus`. */
  setOpen(next: boolean, restoreFocus = false): void {
    if (this.open === next) return
    const { panel } = this
    const lost = restoreFocus || Boolean(panel?.contains(document.activeElement))
    this.open = next
    this.cancelFocus?.()
    this.onOpenChange(next)
    if (next) {
      if (panel) this.cancelFocus = focusWhenShown(panel, () => this.focusFirst())
    } else if (lost) {
      this.root.querySelector<HTMLButtonElement>('.account-switcher-trigger')?.focus({ preventScroll: true })
    }
  }

  announceSelection(name: string): void {
    this.announcer.announce(this.getLabels().selected(name))
  }

  private get panel(): HTMLElement | null {
    return this.root.querySelector<HTMLElement>('.account-switcher-panel')
  }

  private announceEmpty(): void {
    const empty = this.panel?.querySelector('.account-switcher-empty')
    if (empty && !this.wasEmpty && this.open) this.announcer.announce(empty.textContent?.trim() ?? '')
    this.wasEmpty = Boolean(empty)
  }

  private items(): HTMLElement[] {
    return [...this.panel?.querySelectorAll<HTMLElement>('.account-switcher-option, .account-switcher-action') ?? []]
      .filter(item => item.dataset.disabled !== 'true')
  }

  private focusFirst(): void {
    const search = this.panel?.querySelector<HTMLElement>('.account-switcher-search:not([hidden])')
    const items = this.items()
    const target = search ?? items.find(item => item.hasAttribute('aria-current')) ?? items[0]
    target?.focus()
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null
    if (!target || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return

    if (target.closest('.account-switcher-trigger')) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        if (this.open) this.focusFirst()
        else this.setOpen(true)
      }
      return
    }

    const items = this.items()
    if (!this.panel?.contains(target) || items.length === 0) return
    const inSearch = target.classList.contains('account-switcher-search')
    const current = items.findIndex(item => item.contains(target))
    let next: number | undefined
    if (event.key === 'ArrowDown') next = (current + 1) % items.length
    else if (event.key === 'ArrowUp' && !inSearch) next = (current - 1 + items.length) % items.length
    else if (event.key === 'Home' && !inSearch) next = 0
    else if (event.key === 'End' && !inSearch) next = items.length - 1
    if (next === undefined) return
    event.preventDefault()
    items[next]?.focus()
  }

  private readonly onFocusOut = (event: FocusEvent): void => {
    if (this.open && focusLeaves(this.root, event)) this.setOpen(false)
  }

  private readonly onOutsidePointerDown = (event: PointerEvent): void => {
    if (this.open && event.target instanceof Node && !this.root.contains(event.target)) this.setOpen(false)
  }

  private readonly onDocumentKeyDown = (event: KeyboardEvent): void => {
    if (!this.open || event.key !== 'Escape' || event.defaultPrevented) return
    event.preventDefault()
    this.setOpen(false, true)
  }
}
