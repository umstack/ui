import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { observeElementSize } from './element-size.js'
import { findSearchText, foldSearchText } from './search-text.js'
import { h, lastResult } from './view.js'
import type { View, ViewElement, ViewNode } from './view.js'
import { copyButtonView, statusView, ViewController } from './view-controller.js'
import type { ViewState } from './view-controller.js'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export const ALL_LOG_LEVELS: readonly LogLevel[] = ['debug', 'info', 'warn', 'error']

export interface LogEntry {
  /** Unique in the log. Rows with an id stay the same elements when older entries are removed. */
  id?: string
  level: LogLevel
  message: string
  timestamp?: string
  source?: string
  details?: string
}

export interface LogViewerLabels {
  region: string
  search: string
  searchPlaceholder: string
  clearSearch: string
  levelsGroup: string
  debug: string
  info: string
  warn: string
  error: string
  follow: string
  jumpToLatest: string
  copy: string
  copied: string
  copyFailed: string
  empty: string
  noMatches: string
  showDetails: string
  hideDetails: string
  summary: (shown: number, total: number) => string
  followingEnabled: string
  followingPaused: string
  /** Read aloud once when new entries come while following is paused. */
  newEntries: string
}

export interface LogViewerOptions {
  /** Structured log entries. */
  entries?: readonly LogEntry[]
  /** Plain-text log used when `entries` is omitted. Added text is parsed without reading the old lines again. */
  text?: string
  /** Accessible name of the viewer region. */
  label?: string
  /** Controlled active log levels. */
  levels?: readonly LogLevel[]
  /** Uncontrolled initial active log levels. Defaults to all levels. */
  defaultLevels?: readonly LogLevel[]
  onLevelsChange?: (levels: LogLevel[]) => void
  /** Controlled search query. */
  query?: string
  /** Uncontrolled initial search query. */
  defaultQuery?: string
  onQueryChange?: (query: string) => void
  /** Controlled follow-end state. */
  follow?: boolean
  /** Uncontrolled initial follow-end state. Defaults to true. */
  defaultFollow?: boolean
  onFollowChange?: (follow: boolean) => void
  /** Show line numbers. Lines keep their numbers when older entries are removed. Defaults to true. */
  showLineNumbers?: boolean
  /** Show timestamps when present on entries. Defaults to true. */
  showTimestamps?: boolean
  /** Wrap long log messages. Defaults to true. */
  wrapLines?: boolean
  /** Hide the copy button. Defaults to false. */
  hideCopyButton?: boolean
  onCopy?: (text: string) => void
  labels?: Partial<LogViewerLabels>
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

export const logViewerLabels = /* @__PURE__ */ labelTable<LogViewerLabels>(({ t }) => ({
  region: t('logViewer.region', 'Log output'),
  search: t('logViewer.search', 'Search logs'),
  searchPlaceholder: t('logViewer.searchPlaceholder', 'Filter messages…'),
  clearSearch: t('logViewer.clearSearch', 'Clear search'),
  levelsGroup: t('logViewer.levelsGroup', 'Filter by log level'),
  debug: t('logViewer.debug', 'Debug'),
  info: t('logViewer.info', 'Info'),
  warn: t('logViewer.warn', 'Warn'),
  error: t('logViewer.error', 'Error'),
  follow: t('logViewer.follow', 'Follow end'),
  jumpToLatest: t('logViewer.jumpToLatest', 'Jump to latest'),
  copy: t('logViewer.copy', 'Copy logs'),
  copied: t('logViewer.copied', 'Copied'),
  copyFailed: t('logViewer.copyFailed', 'Copy failed'),
  empty: t('logViewer.empty', 'No log entries.'),
  noMatches: t('logViewer.noMatches', 'No log entries match the current filters.'),
  showDetails: t('logViewer.showDetails', 'Show details'),
  hideDetails: t('logViewer.hideDetails', 'Hide details'),
  summary: (shown, total) => t('logViewer.summary', '{shown} of {total}', { shown, total }),
  followingEnabled: t('logViewer.followingEnabled', 'Following latest log entries.'),
  followingPaused: t('logViewer.followingPaused', 'Paused following latest log entries.'),
  newEntries: t('logViewer.newEntries', 'New log entries.'),
}))

const LEVEL_WORDS: Readonly<Record<string, LogLevel>> = {
  TRACE: 'debug', DEBUG: 'debug', INFO: 'info', NOTICE: 'info', WARN: 'warn', WARNING: 'warn',
  ERR: 'error', ERROR: 'error', FATAL: 'error', CRITICAL: 'error', PANIC: 'error',
}
const LEVEL_WORD = Object.keys(LEVEL_WORDS).join('|')
/** A level is a word in brackets, a word before a colon, or a word in capitals. Other words belong to the message. */
const LOG_LEVEL = /*#__PURE__*/ new RegExp(`^(?:\\[(${LEVEL_WORD})\\]:?|(${LEVEL_WORD}):)(?:\\s+|$)`, 'i')
const LOG_LEVEL_CAPITALS = /*#__PURE__*/ new RegExp(`^(${LEVEL_WORD})(?:\\s+|$)`)
const LOG_TIME = /^(\[?)((?:\d{4}-\d{2}-\d{2}[T ])?\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d{2}:?\d{2})?)(\]?)\s+/

function parseLogLine(raw: string, number: number): LogEntry {
  const time = LOG_TIME.exec(raw)
  const hasTime = time !== null && Boolean(time[1]) === Boolean(time[3])
  const rest = hasTime ? raw.slice(time[0].length) : raw
  const level = LOG_LEVEL.exec(rest) ?? LOG_LEVEL_CAPITALS.exec(rest)
  return {
    id: `line-${number}`,
    level: level ? LEVEL_WORDS[(level[1] ?? level[2]!).toUpperCase()]! : 'info',
    ...(hasTime ? { timestamp: time[2]! } : {}),
    message: level ? rest.slice(level[0].length) : rest,
  }
}

function parseLines(text: string, firstNumber: number): LogEntry[] {
  if (!text) return []
  const lines = text.split(/\r\n?|\n/)
  if (lines.at(-1) === '') lines.pop()
  return lines.map((line, index) => parseLogLine(line, firstNumber + index))
}

/** Parses plain multi-line log text into structured `LogEntry` items. */
export function parseLogLines(text: string): LogEntry[] {
  return parseLines(text, 1)
}

/** Reads a growing text. Lines that were complete before keep the same entry objects. */
function createLogTextReader(): (text: string) => readonly LogEntry[] {
  let previous = ''
  let complete = ''
  let completeEntries: LogEntry[] = []
  let entries: LogEntry[] = []
  return text => {
    if (text === previous) return entries
    previous = text
    if (!text.startsWith(complete)) {
      complete = ''
      completeEntries = []
    }
    const end = text.lastIndexOf('\n') + 1
    if (end > complete.length) {
      completeEntries = completeEntries.concat(parseLines(text.slice(complete.length, end), completeEntries.length + 1))
      complete = text.slice(0, end)
    }
    entries = [...completeEntries, ...parseLines(text.slice(end), completeEntries.length + 1)]
    return entries
  }
}

function levelOf(entry: LogEntry): LogLevel {
  // Data from a server can have any level. It must not disappear from the counts and filters.
  return ALL_LOG_LEVELS.includes(entry.level) ? entry.level : 'info'
}

interface FoldedEntry { timestamp?: string; source?: string; message: string; details?: string; text: string }
const foldedEntries = new WeakMap<LogEntry, FoldedEntry>()

function foldedText(entry: LogEntry): string {
  const { timestamp, source, message, details } = entry
  const known = foldedEntries.get(entry)
  if (known && known.message === message && known.source === source && known.timestamp === timestamp && known.details === details) return known.text
  const text = [timestamp, source, message, details].map(part => foldSearchText(part ?? '')).join('\n')
  foldedEntries.set(entry, { timestamp, source, message, details, text })
  return text
}

/** Filters log entries by active levels and Ukrainian-aware folded search query. */
export function filterLogEntries(
  entries: readonly LogEntry[],
  levels: ReadonlySet<LogLevel>,
  query: string,
): { entry: LogEntry; index: number }[] {
  const needle = foldSearchText(query.trim())
  const result: { entry: LogEntry; index: number }[] = []
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]!
    if (!levels.has(levelOf(entry))) continue
    if (needle && !foldedText(entry).includes(needle)) continue
    result.push({ entry, index: i })
  }
  return result
}

/** Counts entries per log level. */
export function countLogLevels(entries: readonly LogEntry[]): Record<LogLevel, number> {
  const counts: Record<LogLevel, number> = { debug: 0, info: 0, warn: 0, error: 0 }
  for (const entry of entries) counts[levelOf(entry)]++
  return counts
}

function markedText(text: string, query: string): ViewNode[] {
  const result: ViewNode[] = []
  let position = 0
  for (const [start, end] of query ? findSearchText(text, query) : []) {
    result.push(text.slice(position, start), h('mark', { class: 'log-viewer-mark' }, text.slice(start, end)))
    position = end
  }
  result.push(text.slice(position))
  return result
}

/** Settings that every row shares. The same object means that a row did not change because of them. */
interface RowSettings {
  query: string
  showLineNumbers: boolean
  showTimestamps: boolean
  labels: LogViewerLabels
}

function rowView(entry: LogEntry, number: number, key: string | undefined, open: boolean, settings: RowSettings): ViewElement {
  const { query, labels } = settings
  const level = levelOf(entry)
  const row = h(
    'div', { class: 'log-viewer-row', 'data-level': level },
    h(
      'div', { class: 'log-viewer-line' },
      settings.showLineNumbers && h('span', { class: 'log-viewer-number', 'aria-hidden': 'true' }, String(number)),
      settings.showTimestamps && entry.timestamp && h('span', { class: 'log-viewer-time' }, markedText(entry.timestamp, query)),
      h('span', { class: 'log-viewer-badge', 'data-level': level }, labels[level]),
      entry.source && h('span', { class: 'log-viewer-source' }, markedText(entry.source, query)),
      h('span', { class: 'log-viewer-message' }, markedText(entry.message, query)),
      entry.details && h(
        'button', { type: 'button', class: 'log-viewer-details-toggle', 'aria-expanded': String(open) },
        open ? labels.hideDetails : labels.showDetails,
      ),
    ),
    entry.details && open && h('div', { class: 'log-viewer-details' }, markedText(entry.details, query)),
  )
  return key === undefined ? row : { ...row, key }
}

interface CachedRow { source: LogEntry; number: number; key: string | undefined; open: boolean; settings: RowSettings; view: ViewElement }

interface LogState extends Pick<ViewState, 'copyState'> {
  levels: ReadonlySet<LogLevel>
  query: string
  follow: boolean
  /** Entries after the last one that the reader saw. */
  unseen: number
  /** Entries that left the start of the log. Lines after them keep their numbers. */
  dropped: number
  isOpen: (entry: LogEntry) => boolean
}

function createLogView() {
  const settingsOf = lastResult((query: string, showLineNumbers: boolean, showTimestamps: boolean, labels: LogViewerLabels): RowSettings => (
    { query, showLineNumbers, showTimestamps, labels }
  ))
  const rows = new WeakMap<LogEntry, CachedRow>()

  const rowOf = (entry: LogEntry, number: number, key: string | undefined, open: boolean, settings: RowSettings) => {
    const known = rows.get(entry)
    const { level, message, timestamp, source, details } = entry
    if (
      known && known.settings === settings && known.number === number && known.key === key && known.open === open
      && known.source.level === level && known.source.message === message && known.source.timestamp === timestamp
      && known.source.source === source && known.source.details === details
    ) return known.view
    const view = rowView(entry, number, key, open, settings)
    rows.set(entry, { source: { level, message, timestamp, source, details }, number, key, open, settings, view })
    return view
  }

  return (options: LogViewerOptions, entries: readonly LogEntry[], state: LogState): { children: ViewElement[]; shown: { entry: LogEntry; index: number }[] } => {
    const labels = logViewerLabels(options.labels, options.i18n)
    const counts = countLogLevels(entries)
    const query = state.query.trim()
    const shown = filterLogEntries(entries, state.levels, query)
    const settings = settingsOf(query, options.showLineNumbers !== false, options.showTimestamps !== false, labels)
    const keys = new Set<string>()
    const rowViews = shown.map(({ entry, index }) => {
      // A repeated id must not make two rows with one key.
      const key = entry.id !== undefined && !keys.has(entry.id) ? entry.id : undefined
      if (key !== undefined) keys.add(key)
      return rowOf(entry, state.dropped + index + 1, key, state.isOpen(entry), settings)
    })
    const children = [
      h(
        'div', { class: 'log-viewer-toolbar' },
        h(
          'div', { class: 'log-viewer-levels', role: 'group', 'aria-label': labels.levelsGroup },
          ALL_LOG_LEVELS.map(level => h(
            'button',
            { type: 'button', class: 'log-viewer-level-btn', 'data-level': level, 'aria-pressed': String(state.levels.has(level)) },
            `${labels[level]} (${counts[level]})`,
          )),
        ),
        h(
          'div', { class: 'log-viewer-search' },
          h('input', {
            type: 'search', class: 'log-viewer-search-input', 'aria-label': labels.search, placeholder: labels.searchPlaceholder,
            value: state.query || undefined,
          }),
          h('button', { type: 'button', class: 'log-viewer-clear', 'aria-label': labels.clearSearch, hidden: !state.query }, '×'),
        ),
        h(
          'div', { class: 'log-viewer-actions' },
          h('span', { class: 'log-viewer-summary' }, labels.summary(shown.length, entries.length)),
          h('button', { type: 'button', class: 'log-viewer-follow', 'aria-pressed': String(state.follow) }, labels.follow),
          copyButtonView('log-viewer-copy', state.copyState, labels, { hidden: Boolean(options.hideCopyButton) }),
        ),
      ),
      h(
        'div',
        {
          class: 'log-viewer-viewport', tabindex: 0, role: 'log', 'aria-label': options.label || labels.region,
          // Many lines in a second would never stop talking. The status tells about new lines once.
          'aria-live': 'off', 'data-wrap': options.wrapLines === false ? 'false' : 'true',
        },
        h(
          'div', { class: 'log-viewer-list' },
          rowViews.length > 0 ? rowViews : h('p', { class: 'log-viewer-empty' }, entries.length === 0 ? labels.empty : labels.noMatches),
        ),
      ),
      h(
        'button', { type: 'button', class: 'log-viewer-jump', hidden: state.follow || state.unseen === 0 },
        state.unseen > 0 ? `${labels.jumpToLatest} (${state.unseen})` : labels.jumpToLatest,
      ),
    ]
    return { children, shown }
  }
}

function logView(children: ViewElement[], message?: string): View {
  return { attributes: {}, children: [...children, statusView('log-viewer-status', message)] }
}

function logEntryText({ level, message, timestamp, source, details }: LogEntry): string {
  const line = [timestamp, `[${level.toUpperCase()}]`, source, message].filter(Boolean).join(' ')
  return details ? `${line}\n${details}` : line
}

/** The first content of a LogViewer, for a server or the first render. */
export function logViewerView(options: LogViewerOptions): View {
  return logView(createLogView()(options, options.entries ?? parseLogLines(options.text ?? ''), {
    levels: new Set(options.levels ?? options.defaultLevels ?? ALL_LOG_LEVELS),
    query: options.query ?? options.defaultQuery ?? '',
    follow: options.follow ?? options.defaultFollow ?? true,
    unseen: 0,
    dropped: 0,
    isOpen: () => false,
  }).children)
}

function isSameEntry(a: LogEntry, b: LogEntry): boolean {
  return a === b || (a.id !== undefined && a.id === b.id)
}

/** Closer to the end than this counts as the end. */
const END_DISTANCE = 24

export class LogViewerController extends ViewController<LogViewerOptions> {
  private readonly render = createLogView()
  private readonly readText = createLogTextReader()
  private localLevels: ReadonlySet<LogLevel> | undefined
  private localQuery: string | undefined
  private localFollow: boolean | undefined
  /** Entries with open details: by id, or by object when there is no id. */
  private readonly openIds = new Set<string>()
  private openEntries = new WeakSet<LogEntry>()
  private pausedByScroll = false
  private lastSeen: LogEntry | undefined
  private unseen = 0
  private dropped = 0
  private entries: readonly LogEntry[] = []
  private shown: { entry: LogEntry; index: number }[] = []
  private filter: { levels: string; query: string } | undefined
  private scrollHeight = 0

  override connect(): void {
    // Text that the reader typed before this code was ready.
    const typed = this.find<HTMLInputElement>('log-viewer-search-input')?.value
    if (!this.connected && typed) this.localQuery ??= typed
    super.connect()
  }

  protected view(): View {
    const options = this.readOptions()
    const entries = options.entries ?? this.readText(options.text ?? '')
    const levels = this.levels()
    const query = this.query()
    const follow = this.follow()
    this.countUnseen(entries, follow)
    this.countDropped(entries)
    const state: LogState = {
      levels, query, follow, unseen: this.unseen, dropped: this.dropped, copyState: this.copyState, isOpen: entry => this.isOpen(entry),
    }
    const { children, shown } = this.render(options, entries, state)
    this.shown = shown

    const filter = { levels: [...levels].sort().join(), query: query.trim() }
    if (this.filter && (filter.levels !== this.filter.levels || filter.query !== this.filter.query)) {
      const labels = logViewerLabels(options.labels, options.i18n)
      this.announce(shown.length === 0 && entries.length > 0 ? labels.noMatches : labels.summary(shown.length, entries.length))
    }
    this.filter = filter
    return logView(children, this.message)
  }

  protected override updated(): void {
    const input = this.find<HTMLInputElement>('log-viewer-search-input')!
    if (input.value !== this.query()) input.value = this.query()
    if (this.follow()) this.scrollToEnd()
    this.scrollHeight = this.viewport().scrollHeight
  }

  protected listen(signal: AbortSignal): void {
    this.root.addEventListener('click', event => {
      const button = (event.target as Element).closest<HTMLElement>('button')
      if (!button) return
      if (button.matches('.log-viewer-level-btn')) this.toggleLevel(button.dataset.level as LogLevel)
      else if (button.matches('.log-viewer-details-toggle')) this.toggleDetails(button)
      else if (button.matches('.log-viewer-follow')) this.setFollow(!this.follow())
      else if (button.matches('.log-viewer-clear')) {
        this.setQuery('')
        this.find('log-viewer-search-input')?.focus()
      } else if (button.matches('.log-viewer-jump')) {
        this.setFollow(true)
        // The button is hidden now, and the focus must not get lost with it.
        this.viewport().focus({ preventScroll: true })
      } else if (button.matches('.log-viewer-copy')) {
        this.copy(
          this.shown.map(({ entry }) => logEntryText({ ...entry, level: levelOf(entry) })).join('\n'),
          () => logViewerLabels(this.readOptions().labels, this.readOptions().i18n),
          text => this.readOptions().onCopy?.(text),
        )
      }
    }, { signal })
    this.root.addEventListener('input', event => {
      const input = event.target as HTMLInputElement
      if (input.matches('.log-viewer-search-input')) this.setQuery(input.value)
    }, { signal })
    this.root.addEventListener('scroll', event => {
      if (event.target === this.viewport()) this.onScroll()
    }, { signal, capture: true })
    queueMicrotask(() => {
      if (signal.aborted) return
      signal.addEventListener('abort', observeElementSize(this.viewport(), () => {
        if (this.follow()) this.scrollToEnd()
      }))
    })
  }

  private viewport(): HTMLElement {
    return this.find('log-viewer-viewport')!
  }

  private levels(): ReadonlySet<LogLevel> {
    const options = this.readOptions()
    return options.levels ? new Set(options.levels) : this.localLevels ?? new Set(options.defaultLevels ?? ALL_LOG_LEVELS)
  }

  private query(): string {
    const options = this.readOptions()
    return options.query ?? this.localQuery ?? options.defaultQuery ?? ''
  }

  private follow(): boolean {
    const options = this.readOptions()
    return options.follow ?? this.localFollow ?? options.defaultFollow ?? true
  }

  private setFollow(follow: boolean, byScroll = false): void {
    this.pausedByScroll = byScroll && !follow
    if (this.readOptions().follow === undefined) this.localFollow = follow
    this.readOptions().onFollowChange?.(follow)
    if (!byScroll) {
      const labels = logViewerLabels(this.readOptions().labels, this.readOptions().i18n)
      this.announce(follow ? labels.followingEnabled : labels.followingPaused)
    }
    this.sync()
  }

  private toggleLevel(level: LogLevel): void {
    const next = new Set(this.levels())
    if (!next.delete(level)) next.add(level)
    if (this.readOptions().levels === undefined) this.localLevels = next
    this.readOptions().onLevelsChange?.(ALL_LOG_LEVELS.filter(item => next.has(item)))
    this.sync()
  }

  private setQuery(query: string): void {
    if (this.readOptions().query === undefined) this.localQuery = query
    this.readOptions().onQueryChange?.(query)
    this.sync()
  }

  private isOpen(entry: LogEntry): boolean {
    return entry.id === undefined ? this.openEntries.has(entry) : this.openIds.has(entry.id)
  }

  private toggleDetails(button: HTMLElement): void {
    const row = button.closest('.log-viewer-row')!
    const entry = this.shown[Array.prototype.indexOf.call(row.parentElement!.children, row)]?.entry
    if (!entry) return
    if (entry.id === undefined) {
      if (!this.openEntries.delete(entry)) this.openEntries.add(entry)
    } else if (!this.openIds.delete(entry.id)) {
      this.openIds.add(entry.id)
    }
    this.sync()
  }

  /** Counts from the last entry that was seen, because a log with a fixed length does not get longer. */
  private countUnseen(entries: readonly LogEntry[], follow: boolean): void {
    const last = entries.at(-1)
    if (follow || !this.lastSeen) {
      this.lastSeen = last
      this.unseen = 0
      return
    }
    const seen = this.lastSeen
    let position = entries.length - 1
    while (position >= 0 && !isSameEntry(entries[position]!, seen)) position--
    const unseen = entries.length - 1 - position
    // Once for each pause, not for each line.
    if (unseen > 0 && this.unseen === 0) this.announce(logViewerLabels(this.readOptions().labels, this.readOptions().i18n).newEntries)
    this.unseen = unseen
  }

  /** Many applications keep only the last lines. The first one that is left tells how many are gone. */
  private countDropped(entries: readonly LogEntry[]): void {
    const previous = this.entries
    this.entries = entries
    const first = entries[0]
    if (previous === entries) return
    const position = first ? previous.findIndex(entry => isSameEntry(entry, first)) : -1
    this.dropped = position === -1 ? 0 : this.dropped + position
  }

  private scrollToEnd(): void {
    const viewport = this.viewport()
    viewport.scrollTop = Math.max(0, viewport.scrollHeight - viewport.clientHeight)
  }

  private onScroll(): void {
    const viewport = this.viewport()
    if (!viewport.scrollHeight) return
    const atEnd = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop <= END_DISTANCE
    if (!atEnd && this.follow()) this.setFollow(false, true)
    // When the content got shorter, the browser moved the reader to the end, not the reader.
    else if (atEnd && this.pausedByScroll && !this.follow() && viewport.scrollHeight === this.scrollHeight) this.setFollow(true, true)
  }
}
