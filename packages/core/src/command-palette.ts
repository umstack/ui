import { LiveStatus } from './live-status.js'
import { DialogController } from './dialog.js'
import { bindHotkey, describeHotkey } from './hotkey.js'
import type { I18nContextValue } from './i18n/context.js'
import { alternateSearchWords, foldSearchText } from './search-text.js'
import { createStoredPreference, parseStoredPreference } from './stored-preference.js'

export interface CommandItem {
  /** Unique key, passed to `onAction`. */
  value: string
  label: string
  /** Heading the command is listed under. */
  section?: string
  description?: string
  /** Extra words that find the command without being shown. */
  keywords?: readonly string[]
  /** Hint only, in hotkey syntax such as `mod+shift+p`. The application binds the shortcut itself. */
  shortcut?: string
  /** SVG path data for a 24×24 outline icon. Adapters also accept a custom icon renderer. */
  icon?: string
  disabled?: boolean
  /** Choosing the command opens a page with these commands instead of running it. */
  children?: readonly CommandItem[]
  /** Title shown in the nested page bar. Defaults to `label`. */
  pageTitle?: string
}

export interface CommandPalettePage {
  value: string
  title: string
  items: readonly CommandItem[]
}

export interface CommandPaletteOptions {
  items?: readonly CommandItem[]
  /** Controls visibility. Omit it to let the palette own its open state. */
  open?: boolean
  /** Shortcut that opens and closes the palette, such as `mod+k`. Nothing is bound when omitted. */
  hotkey?: string
  /** Search text each time the palette opens. */
  defaultQuery?: string
  /** Pass `false` when `items` already answer the query, for example from a server. */
  filter?: false | ((item: CommandItem, query: string) => boolean)
  /** Locale for letter case. Defaults to the browser's. */
  locale?: string
  i18n?: I18nContextValue
  loading?: boolean
  /** Close before running a command. Defaults to true. */
  closeOnSelect?: boolean
  /** Accessible name of the dialog, its search field and the results. */
  label?: string
  placeholder?: string
  emptyContent?: string
  loadingContent?: string
  closeLabel?: string
  /** Label for the back button shown on nested pages. Defaults to "Back". */
  backLabel?: string
  /** `localStorage` key that keeps recent and favourite commands between visits. */
  storageKey?: string
  /** Show the commands that ran last while the search is empty. */
  showRecent?: boolean
  /** Maximum number of recent commands kept. Defaults to 5. */
  maxRecent?: number
  recentValues?: readonly string[]
  defaultRecentValues?: readonly string[]
  onRecentChange?: (values: string[]) => void
  /** Let people mark favourites with the star or Shift+Enter, and list them first while the search is empty. */
  allowFavorites?: boolean
  favoriteValues?: readonly string[]
  defaultFavoriteValues?: readonly string[]
  onFavoriteChange?: (values: string[]) => void
  recentSectionLabel?: string
  favoriteSectionLabel?: string
  favoriteAddLabel?: (item: CommandItem) => string
  favoriteRemoveLabel?: (item: CommandItem) => string
  /** Spoken after a favourite was added or removed. */
  formatFavorite?: (item: CommandItem, favorite: boolean) => string
  /** Result count spoken by screen readers. */
  formatResults?: (count: number) => string
  onOpenChange?: (open: boolean) => void
  onQueryChange?: (query: string) => void
  onPageChange?: (pages: readonly CommandPalettePage[]) => void
  onAction?: (value: string, item: CommandItem) => void
}

export interface CommandPaletteEntry {
  id: string
  item: CommandItem
  active: boolean
  disabled: boolean
  hasChildren: boolean
  favorite: boolean
  favoriteLabel: string | undefined
  descriptionId: string | undefined
  shortcutKeys: string[]
  ariaKeyShortcuts: string | undefined
}

export interface CommandPaletteGroup {
  /** Empty for commands without a section. */
  section: string
  entries: CommandPaletteEntry[]
}

export interface CommandPaletteView {
  open: boolean
  listId: string
  label: string
  placeholder: string
  closeLabel: string
  backLabel: string
  pages: readonly CommandPalettePage[]
  allowFavorites: boolean
  /** `aria-keyshortcuts` of the search field: the key that marks the highlighted command as a favourite. */
  favoriteShortcut: string | undefined
  loading: boolean
  groups: CommandPaletteGroup[]
  total: number
  active: CommandPaletteEntry | undefined
  /** Loading, empty or result-count text. Visible when there are no results. */
  status: string
  /** `status` for the live region: empty while closed, and held back while typing changes it quickly. */
  announcement: string
}

export interface CommandPaletteElements {
  dialog: HTMLDialogElement
  input: HTMLInputElement
  list: HTMLElement
}

const queryWords = (query: string, locale?: string) =>
  foldSearchText(query, locale).split(/\s+/).filter(Boolean).map(word => [word])

const wordChar = /[\p{L}\p{N}]/u

/** 3 for a match at the start of the text, 2 at the start of a word, 1 inside a word, 0 for none. */
function matchPosition(text: string, word: string): number {
  let best = 0
  for (let index = text.indexOf(word); index >= 0; index = text.indexOf(word, index + 1)) {
    if (index === 0) return 3
    if (!wordChar.test(text[index - 1]!)) return 2
    best = 1
  }
  return best
}

interface FoldedCommandCache {
  locale: string | undefined
  label?: string
  foldedLabel?: string
  description?: string
  foldedDescription?: string
  keywords?: string[]
  foldedKeywords?: string[]
}

const foldedCommandCache = new WeakMap<CommandItem, FoldedCommandCache>()

/** The folded texts of a command, folded again only when the application changed them. */
function foldCommand(item: CommandItem, locale?: string): FoldedCommandCache {
  let cached = foldedCommandCache.get(item)
  if (!cached || cached.locale !== locale) foldedCommandCache.set(item, cached = { locale })
  if (cached.label !== item.label) {
    cached.label = item.label
    cached.foldedLabel = foldSearchText(item.label, locale)
  }
  return cached
}

/** Label (7..9) strictly outranks keywords (4..6), which strictly outrank descriptions (1..3). */
function scoreWord(item: CommandItem, cached: FoldedCommandCache, word: string, locale?: string): number {
  const labelPos = matchPosition(cached.foldedLabel!, word)
  if (labelPos) return 6 + labelPos
  const { keywords, description } = item
  if (keywords?.length) {
    if (!cached.keywords || cached.keywords.length !== keywords.length || cached.keywords.some((v, i) => v !== keywords[i])) {
      cached.keywords = [...keywords]
      cached.foldedKeywords = keywords.filter(Boolean).map(keyword => foldSearchText(keyword, locale))
    }
    let bestKeyword = 0
    for (const text of cached.foldedKeywords!) {
      bestKeyword = Math.max(bestKeyword, matchPosition(text, word))
      if (bestKeyword === 3) break
    }
    if (bestKeyword) return 3 + bestKeyword
  }
  if (!description) return 0
  if (cached.description !== description) {
    cached.description = description
    cached.foldedDescription = foldSearchText(description, locale)
  }
  return matchPosition(cached.foldedDescription!, word)
}

/** Every word must match somewhere, in one of its spellings. */
function scoreCommand(item: CommandItem, words: readonly (readonly string[])[], locale?: string): number {
  const cached = foldCommand(item, locale)
  let total = 0
  for (const spellings of words) {
    let best = 0
    for (const word of spellings) best = Math.max(best, scoreWord(item, cached, word, locale))
    if (!best) return 0
    total += best
  }
  return total
}

/** The palette's own matching, for a custom `filter` that treats only some commands differently. */
export function commandMatches(item: CommandItem, query: string, locale?: string): boolean {
  const words = queryWords(query, locale)
  if (!words.length || scoreCommand(item, words, locale) > 0) return true
  const alternate = alternateSearchWords(query, locale)
  return !!alternate && scoreCommand(item, alternate, locale) > 0
}

function collectAllItems(items: readonly CommandItem[] | undefined, target = new Map<string, CommandItem>()): Map<string, CommandItem> {
  if (!items) return target
  for (const item of items) {
    if (!target.has(item.value)) target.set(item.value, item)
    if (item.children?.length) collectAllItems(item.children, target)
  }
  return target
}

function deduplicateCommands(source: readonly CommandItem[] | undefined): CommandItem[] {
  if (!source?.length) return []
  const items: CommandItem[] = []
  const positions = new Map<string, number>()
  for (const item of source) {
    const existing = positions.get(item.value)
    if (existing !== undefined) {
      items[existing] = item
    } else {
      positions.set(item.value, items.length)
      items.push(item)
    }
  }
  return items
}

function filterCommands(sourceItems: readonly CommandItem[] | undefined, options: CommandPaletteOptions, query: string): CommandItem[] {
  const items = deduplicateCommands(sourceItems)
  const { filter } = options
  const locale = options.locale ?? options.i18n?.locale
  if (filter === false || !query.trim()) return items
  if (filter) return items.filter(item => filter(item, query))
  const words = queryWords(query, locale)
  if (!words.length) return items
  // Stable sort: equally good matches keep the order the application chose.
  const ranked = (wanted: readonly (readonly string[])[]): CommandItem[] => {
    const scored: { item: CommandItem; score: number }[] = []
    for (const item of items) {
      const score = scoreCommand(item, wanted, locale)
      if (score > 0) scored.push({ item, score })
    }
    scored.sort((a, b) => b.score - a.score)
    return scored.map(entry => entry.item)
  }
  const direct = ranked(words)
  if (direct.length) return direct
  const alternate = alternateSearchWords(query, locale)
  return alternate ? ranked(alternate) : direct
}

// The change callbacks do not count: some adapters always pass them, whether anybody listens or not.
const tracksFavorites = (options: CommandPaletteOptions) => Boolean(options.allowFavorites || options.favoriteValues
  || options.defaultFavoriteValues)
const tracksRecent = (options: CommandPaletteOptions) => Boolean(options.showRecent || options.recentValues
  || options.defaultRecentValues)

const stringList = (value: unknown) => Array.isArray(value) ? value.filter(item => typeof item === 'string') : []

/** Anything may be stored under the key, by an older version or by hand. */
function parseHistory(raw: string): { recent: string[]; favorites: string[] } | undefined {
  const stored: unknown = JSON.parse(raw)
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return undefined
  const { recent, favorites } = stored as Record<string, unknown>
  return { recent: stringList(recent), favorites: stringList(favorites) }
}

interface CachedView {
  options: CommandPaletteOptions
  query: string
  activeValue: string | undefined
  opened: boolean
  started: boolean
  pages: CommandPalettePage[]
  recent: string[]
  favorites: string[]
  announcement: string | undefined
  view: CommandPaletteView
}

/** Query, page stack, recent/favourite, and highlight state. `view` only reads it, so renderers can call it while rendering. */
export class CommandPaletteState {
  private cached: CachedView | undefined
  query = ''
  /** Command the user moved to. The first enabled result is highlighted otherwise. */
  activeValue: string | undefined
  opened: boolean
  /** Results are rendered from the first opening on, and stay in place during the closing animation. */
  started = false
  /** Open pages, the visible one last. */
  pages: CommandPalettePage[] = []
  /** Recent commands when the owner does not control them, the last one first. */
  recent: string[] = []
  /** Favourite commands when the owner does not control them. */
  favorites: string[] = []
  /** Spoken once instead of the number of results. */
  announcement: string | undefined
  private defaultsInitialized = false
  readonly live = new LiveStatus()

  constructor(readonly id: string, defaultOpen = false) { this.opened = defaultOpen }

  private ensureDefaults(options: CommandPaletteOptions) {
    if (this.defaultsInitialized) return
    this.defaultsInitialized = true
    if (options.defaultRecentValues?.length) this.recent = [...new Set(options.defaultRecentValues)]
    if (options.defaultFavoriteValues?.length) this.favorites = [...new Set(options.defaultFavoriteValues)]
  }

  /** The open pages with their current commands. A page whose command is gone keeps what it had. */
  currentPages(options: CommandPaletteOptions): CommandPalettePage[] {
    let level = options.items
    return this.pages.map(page => {
      const item = level?.find(candidate => candidate.value === page.value)
      const current = item?.children?.length ? { value: page.value, title: item.pageTitle || item.label, items: item.children } : page
      level = current.items
      return current
    })
  }

  resolvedRecent(options: CommandPaletteOptions): readonly string[] {
    this.ensureDefaults(options)
    return options.recentValues ?? this.recent
  }

  resolvedFavorites(options: CommandPaletteOptions): readonly string[] {
    this.ensureDefaults(options)
    return options.favoriteValues ?? this.favorites
  }

  /** Pass a new options object when an option or item changed. Repeated calls with the same one are cheap. */
  view(options: CommandPaletteOptions): CommandPaletteView {
    this.ensureDefaults(options)
    const { query, activeValue, opened, started, pages, recent, favorites, announcement } = this
    let { cached } = this
    // The lists are replaced on every change, never edited, so comparing references is enough.
    if (
      !cached ||
      cached.options !== options ||
      cached.query !== query ||
      cached.activeValue !== activeValue ||
      cached.opened !== opened ||
      cached.started !== started ||
      cached.pages !== pages ||
      cached.recent !== recent ||
      cached.favorites !== favorites ||
      cached.announcement !== announcement
    ) {
      cached = { options, query, activeValue, opened, started, pages, recent, favorites, announcement, view: this.compute(options) }
      this.cached = cached
    }
    const spoken = this.live.text(cached.view.open ? cached.view.status : '')
    if (spoken !== cached.view.announcement) cached.view = { ...cached.view, announcement: spoken }
    return cached.view
  }

  private compute(options: CommandPaletteOptions): CommandPaletteView {
    const { i18n } = options
    const groups = new Map<string, CommandPaletteEntry[]>()
    const entries: CommandPaletteEntry[] = []
    const allowFavorites = tracksFavorites(options)
    const showRecent = tracksRecent(options)
    const favoriteList = this.resolvedFavorites(options)
    const favoriteSet = new Set(favoriteList)
    const recentList = this.resolvedRecent(options)
    const pages = this.currentPages(options)
    const currentPage = pages.at(-1)
    const currentItems = currentPage ? currentPage.items : options.items

    const toEntry = (item: CommandItem): CommandPaletteEntry => {
      const id = `${this.id}-option-${encodeURIComponent(item.value)}`
      const hint = item.shortcut ? describeHotkey(item.shortcut) : undefined
      const isFav = favoriteSet.has(item.value)
      const hasChildren = Boolean(item.children?.length)
      return {
        id,
        item,
        active: false,
        disabled: Boolean(item.disabled),
        hasChildren,
        favorite: isFav,
        favoriteLabel: allowFavorites && !hasChildren
          ? (isFav
            ? options.favoriteRemoveLabel?.(item) ?? i18n?.t('commandPalette.removeFavorite', 'Remove {name} from favourites', { name: item.label }) ?? `Remove ${item.label} from favourites`
            : options.favoriteAddLabel?.(item) ?? i18n?.t('commandPalette.addFavorite', 'Add {name} to favourites', { name: item.label }) ?? `Add ${item.label} to favourites`)
          : undefined,
        descriptionId: item.description ? `${id}-description` : undefined,
        shortcutKeys: hint?.keys ?? [],
        ariaKeyShortcuts: hint?.ariaKeyShortcuts,
      }
    }

    const pushToGroup = (section: string, entry: CommandPaletteEntry) => {
      const group = groups.get(section)
      if (group) group.push(entry)
      else groups.set(section, [entry])
    }

    if (this.started) {
      const filtered = filterCommands(currentItems, options, this.query)
      const placed = new Set<string>()
      const atRootEmptyQuery = !currentPage && !this.query.trim() && options.filter !== false

      if (atRootEmptyQuery && (allowFavorites || showRecent)) {
        const allItems = collectAllItems(options.items)
        if (allowFavorites && favoriteList.length) {
          const favSection = options.favoriteSectionLabel || (i18n?.t('commandPalette.favorites', 'Favourites') ?? 'Favourites')
          for (const value of favoriteList) {
            const item = allItems.get(value)
            if (!item || placed.has(item.value)) continue
            placed.add(item.value)
            pushToGroup(favSection, toEntry(item))
          }
        }
        if (showRecent && recentList.length) {
          const recSection = options.recentSectionLabel || (i18n?.t('commandPalette.recent', 'Recent') ?? 'Recent')
          const maxRecent = options.maxRecent ?? 5
          let count = 0
          for (const value of recentList) {
            if (count >= maxRecent) break
            const item = allItems.get(value)
            if (!item || placed.has(item.value)) continue
            placed.add(item.value)
            pushToGroup(recSection, toEntry(item))
            count++
          }
        }
      }

      for (const item of filtered) {
        if (placed.has(item.value)) continue
        placed.add(item.value)
        pushToGroup(item.section ?? '', toEntry(item))
      }

      // Sections move together, so this is the order on screen and for the arrow keys.
      for (const group of groups.values()) entries.push(...group)
    }

    // Results still answer the previous query while the owner loads the next ones, so Enter must not run them.
    const stale = Boolean(options.loading && options.filter === false)
    let firstEnabled: CommandPaletteEntry | undefined
    let active: CommandPaletteEntry | undefined
    for (const entry of entries) {
      if (entry.disabled) continue
      firstEnabled ??= entry
      if (entry.item.value === this.activeValue) {
        active = entry
        break
      }
    }
    active ??= stale ? undefined : firstEnabled
    if (active) active.active = true
    const total = entries.length
    const results = !total ? options.emptyContent || (i18n?.t('commandPalette.empty', 'No commands found') ?? 'No commands found')
      : options.formatResults?.(total) ?? (i18n
        ? i18n.t('commandPalette.results', { one: '{count} command available.', other: '{count} commands available.' }, { count: total })
        : `${total} command${total === 1 ? '' : 's'} available.`)
    return {
      open: options.open ?? this.opened,
      listId: `${this.id}-list`,
      label: currentPage ? currentPage.title : options.label || (i18n?.t('commandPalette.label', 'Command palette') ?? 'Command palette'),
      placeholder: options.placeholder ?? (i18n?.t('commandPalette.placeholder', 'Search commands…') ?? 'Search commands…'),
      closeLabel: options.closeLabel || (i18n?.t('commandPalette.close', 'Close') ?? 'Close'),
      backLabel: options.backLabel || (i18n?.t('commandPalette.back', 'Back') ?? 'Back'),
      pages,
      allowFavorites,
      favoriteShortcut: allowFavorites ? 'Shift+Enter' : undefined,
      loading: Boolean(options.loading),
      groups: [...groups].map(([section, group]) => ({ section, entries: group })),
      total,
      active,
      status: !this.started ? ''
        : options.loading ? options.loadingContent || (i18n?.t('commandPalette.loading', 'Loading commands…') ?? 'Loading commands…')
        : (total ? this.announcement : undefined) ?? (currentPage && total && !this.query ? `${currentPage.title}. ${results}` : results),
      announcement: '',
    }
  }
}

/** Dialog, keyboard, pointer, nested pages, recents/favourites, and shortcut behavior. Renderers own the nodes and call `commit` after each render. */
export class CommandPaletteController {
  private options: CommandPaletteOptions = {}
  private dialogController: DialogController
  private signal: AbortSignal | undefined
  private hotkey: string | undefined
  private releaseHotkey: (() => void) | undefined
  private revealActive = false

  constructor(readonly state: CommandPaletteState, readonly elements: CommandPaletteElements, private render: () => void) {
    this.dialogController = new DialogController(elements.dialog, state.id)
  }

  connect(signal: AbortSignal) {
    if (signal.aborted) return
    this.signal = signal
    const { dialog, input, list } = this.elements
    signal.addEventListener('abort', () => {
      this.releaseHotkey?.()
      this.releaseHotkey = undefined
      this.hotkey = undefined
      this.state.live.clear()
    }, { once: true })
    this.state.live.release = this.render
    this.dialogController.connect(signal)
    input.addEventListener('input', () => {
      this.state.query = input.value
      this.state.activeValue = undefined
      this.state.announcement = undefined
      list.scrollTop = 0
      this.options.onQueryChange?.(input.value)
      this.render()
    }, { signal })
    input.addEventListener('keydown', event => this.key(event), { signal })
    // Pressing a result, heading or gap must not take focus from the search field. The list itself owns its scrollbar.
    dialog.addEventListener('mousedown', event => {
      const target = event.target as Element
      if (target !== dialog && target !== list && !target.closest('input, button')) event.preventDefault()
    }, { signal })
    dialog.addEventListener('click', event => {
      const target = event.target instanceof Element ? event.target : null
      if (!target) return
      const backButton = target.closest<HTMLElement>('[data-command-back]')
      if (backButton && dialog.contains(backButton)) {
        this.popPage()
        input.focus({ preventScroll: true })
        return
      }
      const crumb = target.closest<HTMLElement>('[data-command-crumb]')
      if (crumb && dialog.contains(crumb)) {
        const depth = Number(crumb.dataset.commandCrumb)
        if (Number.isFinite(depth) && depth >= 0) {
          this.goToPageDepth(depth)
          input.focus({ preventScroll: true })
        }
      }
    }, { signal })
    list.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return
      const entry = this.entryAt(event.target)
      if (entry && !entry.disabled && !entry.active) this.highlight(entry)
    }, { signal })
    list.addEventListener('click', event => {
      const target = event.target instanceof Element ? event.target : null
      const favButton = target?.closest<HTMLElement>('[data-command-favorite]')
      if (favButton && list.contains(favButton)) {
        const value = favButton.dataset.commandFavorite
        if (value) this.toggleFavorite(value)
        input.focus({ preventScroll: true })
        return
      }
      const entry = this.entryAt(event.target)
      if (entry && !entry.disabled) this.run(entry.item)
      else input.focus({ preventScroll: true })
    }, { signal })
  }

  /** Apply the latest options to the browser. Call after the rendered nodes are in place. */
  commit(options: CommandPaletteOptions) {
    this.options = options
    if (!this.signal || this.signal.aborted) return
    if (options.hotkey !== this.hotkey) {
      this.releaseHotkey?.()
      this.hotkey = options.hotkey
      this.releaseHotkey = options.hotkey ? bindHotkey(options.hotkey, () => this.requestOpen(!this.view.open)) : undefined
    }
    const { dialog, input, list } = this.elements
    const wasOpen = dialog.open
    const { open, active, label, status } = this.view
    this.state.live.say(open ? status : '')
    this.syncDialog(open, label)
    if (dialog.open && !wasOpen) {
      this.start()
      return
    }
    if (this.revealActive && active) {
      this.revealActive = false
      // The first command also brings its heading back into view.
      if (this.view.groups[0]?.entries[0]?.id === active.id) list.scrollTop = 0
      else list.ownerDocument.getElementById(active.id)?.scrollIntoView?.({ block: 'nearest' })
    }
    if (input.value !== this.state.query) input.value = this.state.query
  }

  requestOpen(open: boolean) {
    if (open === this.view.open) return
    if (this.options.open === undefined) this.state.opened = open
    this.options.onOpenChange?.(open)
    // Also restores the dialog when a controlled owner keeps its previous value.
    this.render()
  }

  pushPage(item: CommandItem) {
    if (!item.children?.length) return
    this.state.pages = [...this.state.pages, { value: item.value, title: item.pageTitle || item.label, items: item.children }]
    this.resetQueryForPageChange()
  }

  popPage() {
    if (!this.state.pages.length) return
    this.state.pages = this.state.pages.slice(0, -1)
    this.resetQueryForPageChange()
  }

  goToPageDepth(depth: number) {
    if (depth < 0 || depth >= this.state.pages.length) return
    this.state.pages = this.state.pages.slice(0, depth)
    this.resetQueryForPageChange()
  }

  toggleFavorite(value: string) {
    const current = this.state.resolvedFavorites(this.options)
    const exists = current.includes(value)
    const next = exists ? current.filter(v => v !== value) : [...current, value]
    if (this.options.favoriteValues === undefined) {
      this.state.favorites = next
      this.store()
    }
    const item = collectAllItems(this.options.items).get(value)
    if (item) {
      this.state.announcement = this.options.formatFavorite?.(item, !exists)
        ?? (exists
          ? this.options.i18n?.t('commandPalette.favoriteRemoved', '{name} removed from favourites', { name: item.label }) ?? `${item.label} removed from favourites`
          : this.options.i18n?.t('commandPalette.favoriteAdded', '{name} added to favourites', { name: item.label }) ?? `${item.label} added to favourites`)
    }
    // The answer to the reader's own action must not wait behind an earlier result count.
    this.state.live.clear()
    this.options.onFavoriteChange?.(next)
    this.render()
  }

  private recordRecent(value: string) {
    const { options, state } = this
    if (!tracksRecent(options)) return
    // Commands that are gone would push out the ones people can still run.
    const known = options.filter === false ? undefined : collectAllItems(options.items)
    const next = [value, ...state.resolvedRecent(options).filter(recent => recent !== value && (known?.has(recent) ?? true))]
      .slice(0, Math.max(1, options.maxRecent ?? 5))
    if (options.recentValues === undefined) {
      state.recent = next
      this.store()
    }
    options.onRecentChange?.(next)
  }

  private store() {
    const { storageKey } = this.options
    if (storageKey) createStoredPreference(storageKey).set(JSON.stringify({ recent: this.state.recent, favorites: this.state.favorites }))
  }

  /** Read at each opening, so the palette also shows what another tab stored. */
  private restore() {
    const { storageKey } = this.options
    const stored = storageKey && parseStoredPreference(createStoredPreference(storageKey).getSnapshot(), undefined, parseHistory)
    if (stored) Object.assign(this.state, stored)
  }

  private resetQueryForPageChange() {
    const changed = this.state.query !== ''
    this.state.query = ''
    this.state.activeValue = undefined
    this.state.announcement = undefined
    this.state.live.clear()
    this.elements.input.value = ''
    this.elements.list.scrollTop = 0
    if (changed) this.options.onQueryChange?.('')
    this.options.onPageChange?.(this.state.pages.slice())
    this.render()
  }

  private get view() { return this.state.view(this.options) }

  private syncDialog(open: boolean, label: string) {
    this.dialogController.update({
      open, label, dismissable: true,
      initialFocus: () => this.elements.input,
      onRequestClose: reason => {
        if (reason === 'escape' && this.state.pages.length > 0) {
          this.popPage()
          this.elements.input.focus({ preventScroll: true })
          return
        }
        this.requestOpen(false)
      },
    })
  }

  private start() {
    const { state, options } = this
    const query = options.defaultQuery ?? ''
    const changed = query !== state.query
    const hadPages = state.pages.length > 0
    // The first view sets the defaults, which stored values replace.
    state.view(options)
    this.restore()
    state.started = true
    state.announcement = undefined
    state.pages = []
    state.query = query
    state.activeValue = undefined
    this.elements.input.value = query
    this.elements.input.select()
    this.elements.list.scrollTop = 0
    if (hadPages) options.onPageChange?.([])
    if (changed) options.onQueryChange?.(query)
    this.render()
  }

  private entryAt(target: EventTarget | null) {
    const id = target instanceof Element ? target.closest('[role="option"]')?.id : undefined
    if (!id) return undefined
    for (const group of this.view.groups) {
      for (const entry of group.entries) {
        if (entry.id === id) return entry
      }
    }
    return undefined
  }

  private highlight(entry: CommandPaletteEntry | undefined) {
    if (!entry) return
    this.state.activeValue = entry.item.value
    this.state.announcement = undefined
    this.render()
  }

  private key(event: KeyboardEvent) {
    // Safari reports the Enter that commits an IME composition only through keyCode 229.
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229
      || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.shiftKey) {
      const { active, favoriteShortcut } = this.view
      if (event.key !== 'Enter' || !favoriteShortcut || !active?.favoriteLabel) return
      event.preventDefault()
      if (!event.repeat) this.toggleFavorite(active.item.value)
      return
    }
    if (event.key === 'Escape' && this.state.pages.length > 0) {
      // A browser closes the dialog by force when its close request is refused twice in a row.
      event.preventDefault()
      this.popPage()
      return
    }
    // Holding the key to clear the search must not also leave the page.
    if (event.key === 'Backspace' && !event.repeat && this.elements.input.value === '' && this.state.pages.length > 0) {
      event.preventDefault()
      this.popPage()
      return
    }
    const { key } = event
    if (key === 'Enter') {
      const { active } = this.view
      event.preventDefault()
      // The key that pressed the opener may still be held down.
      if (active && !event.repeat) this.run(active.item)
      return
    }
    if (
      key !== 'ArrowDown' &&
      key !== 'ArrowUp' &&
      key !== 'PageDown' &&
      key !== 'PageUp' &&
      key !== 'Home' &&
      key !== 'End'
    ) return
    const enabled: CommandPaletteEntry[] = []
    let index = -1
    for (const group of this.view.groups) {
      for (const entry of group.entries) {
        if (entry.disabled) continue
        if (entry.active) index = enabled.length
        enabled.push(entry)
      }
    }
    const last = enabled.length - 1
    let next: number
    switch (key) {
      case 'ArrowDown': next = index >= last ? 0 : index + 1; break
      case 'ArrowUp': next = index <= 0 ? last : index - 1; break
      case 'PageDown': next = Math.min(last, index + 10); break
      case 'PageUp': next = Math.max(0, index - 10); break
      case 'Home': next = 0; break
      case 'End': next = last; break
      default: return
    }
    event.preventDefault()
    this.revealActive = true
    this.highlight(enabled[next])
  }

  private run(item: CommandItem) {
    if (item.children?.length) {
      this.pushPage(item)
      this.elements.input.focus({ preventScroll: true })
      return
    }
    this.recordRecent(item.value)
    const { onAction, closeOnSelect } = this.options
    if (closeOnSelect !== false) {
      this.requestOpen(false)
      // Close now instead of after the owner renders. The command then starts with focus already
      // restored, and a dialog that it opens returns focus to the right element.
      this.syncDialog(false, this.view.label)
    }
    onAction?.(item.value, item)
    this.render()
  }
}
