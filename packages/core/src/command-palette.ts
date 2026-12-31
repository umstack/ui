import { DialogController } from './dialog.js'
import { bindHotkey, describeHotkey } from './hotkey.js'
import { alternateSearchWords, foldSearchText } from './search-text.js'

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
  loading?: boolean
  /** Close before running a command. Defaults to true. */
  closeOnSelect?: boolean
  /** Accessible name of the dialog, its search field and the results. */
  label?: string
  placeholder?: string
  emptyContent?: string
  loadingContent?: string
  closeLabel?: string
  /** Result count spoken by screen readers. */
  formatResults?: (count: number) => string
  onOpenChange?: (open: boolean) => void
  onQueryChange?: (query: string) => void
  onAction?: (value: string, item: CommandItem) => void
}

export interface CommandPaletteEntry {
  id: string
  item: CommandItem
  active: boolean
  disabled: boolean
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
  loading: boolean
  groups: CommandPaletteGroup[]
  total: number
  active: CommandPaletteEntry | undefined
  /** Loading, empty or result-count text. Visible when there are no results, always announced. */
  status: string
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

function filterCommands(options: CommandPaletteOptions, query: string): CommandItem[] {
  const items = deduplicateCommands(options.items)
  const { filter, locale } = options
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

interface CachedView {
  options: CommandPaletteOptions
  query: string
  activeValue: string | undefined
  opened: boolean
  started: boolean
  view: CommandPaletteView
}

/** Query and highlight state. `view` only reads it, so renderers can call it while rendering. */
export class CommandPaletteState {
  private cached: CachedView | undefined
  query = ''
  /** Command the user moved to. The first enabled result is highlighted otherwise. */
  activeValue: string | undefined
  opened: boolean
  /** Results are rendered from the first opening on, and stay in place during the closing animation. */
  started = false

  constructor(readonly id: string, defaultOpen = false) { this.opened = defaultOpen }

  /** Pass a new options object when an option or item changed. Repeated calls with the same one are cheap. */
  view(options: CommandPaletteOptions): CommandPaletteView {
    const cached = this.cached
    if (
      cached &&
      cached.options === options &&
      cached.query === this.query &&
      cached.activeValue === this.activeValue &&
      cached.opened === this.opened &&
      cached.started === this.started
    ) {
      return cached.view
    }
    const view = this.compute(options)
    this.cached = {
      options,
      query: this.query,
      activeValue: this.activeValue,
      opened: this.opened,
      started: this.started,
      view,
    }
    return view
  }

  private compute(options: CommandPaletteOptions): CommandPaletteView {
    const groups = new Map<string, CommandPaletteEntry[]>()
    const entries: CommandPaletteEntry[] = []
    if (this.started) {
      for (const item of filterCommands(options, this.query)) {
        const section = item.section ?? ''
        const id = `${this.id}-option-${encodeURIComponent(item.value)}`
        const hint = item.shortcut ? describeHotkey(item.shortcut) : undefined
        const entry: CommandPaletteEntry = {
          id, item, active: false, disabled: Boolean(item.disabled),
          descriptionId: item.description ? `${id}-description` : undefined,
          shortcutKeys: hint?.keys ?? [], ariaKeyShortcuts: hint?.ariaKeyShortcuts,
        }
        const group = groups.get(section)
        if (group) group.push(entry)
        else groups.set(section, [entry])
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
    const groupList: CommandPaletteGroup[] = []
    for (const [section, group] of groups) groupList.push({ section, entries: group })
    const total = entries.length
    return {
      open: options.open ?? this.opened,
      listId: `${this.id}-list`,
      label: options.label || 'Command palette',
      placeholder: options.placeholder ?? 'Search commands…',
      closeLabel: options.closeLabel || 'Close',
      loading: Boolean(options.loading),
      groups: groupList,
      total,
      active,
      status: !this.started ? ''
        : options.loading ? options.loadingContent || 'Loading commands…'
        : !total ? options.emptyContent || 'No commands found'
        : options.formatResults?.(total) ?? `${total} command${total === 1 ? '' : 's'} available.`,
    }
  }
}

/** Dialog, keyboard, pointer and shortcut behavior. Renderers own the nodes and call `commit` after each render. */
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
    }, { once: true })
    this.dialogController.connect(signal)
    input.addEventListener('input', () => {
      this.state.query = input.value
      this.state.activeValue = undefined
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
    list.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return
      const entry = this.entryAt(event.target)
      if (entry && !entry.disabled && !entry.active) this.highlight(entry)
    }, { signal })
    list.addEventListener('click', event => {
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
    const { open, active, label } = this.view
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

  private get view() { return this.state.view(this.options) }

  private syncDialog(open: boolean, label: string) {
    this.dialogController.update({
      open, label, dismissable: true,
      initialFocus: () => this.elements.input,
      onRequestClose: () => this.requestOpen(false),
    })
  }

  private start() {
    const { state, options } = this
    const query = options.defaultQuery ?? ''
    const changed = query !== state.query
    state.started = true
    state.query = query
    state.activeValue = undefined
    this.elements.input.value = query
    this.elements.input.select()
    this.elements.list.scrollTop = 0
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
    this.render()
  }

  private key(event: KeyboardEvent) {
    // Safari reports the Enter that commits an IME composition only through keyCode 229.
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229
      || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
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
