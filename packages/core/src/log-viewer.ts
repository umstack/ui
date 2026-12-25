import { CopyController } from './copy-button.js'
import { createMediaQuery, reducedMotionQuery } from './media-query.js'
import { foldSearchText } from './search-text.js'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export const ALL_LOG_LEVELS: readonly LogLevel[] = ['debug', 'info', 'warn', 'error']

export interface LogEntry {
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
}

export interface LogViewerOptions {
  /** Structured log entries. */
  entries?: readonly LogEntry[]
  /** Optional raw plain-text log lines parsed into entries when `entries` is omitted. */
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
  /** Show line numbers. Defaults to true. */
  showLineNumbers?: boolean
  /** Show timestamps when present on entries. Defaults to true. */
  showTimestamps?: boolean
  /** Wrap long log messages. Defaults to true. */
  wrapLines?: boolean
  /** Hide the copy button. Defaults to false. */
  hideCopyButton?: boolean
  onCopy?: (text: string) => void
  labels?: Partial<LogViewerLabels>
}

const defaultLabels: LogViewerLabels = {
  region: 'Log output',
  search: 'Search logs',
  searchPlaceholder: 'Filter messages…',
  clearSearch: 'Clear search',
  levelsGroup: 'Filter by log level',
  debug: 'Debug',
  info: 'Info',
  warn: 'Warn',
  error: 'Error',
  follow: 'Follow end',
  jumpToLatest: 'Jump to latest',
  copy: 'Copy logs',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  empty: 'No log entries.',
  noMatches: 'No log entries match the current filters.',
  showDetails: 'Show details',
  hideDetails: 'Hide details',
  summary: (shown, total) => `${shown} of ${total}`,
  followingEnabled: 'Following latest log entries.',
  followingPaused: 'Paused following latest log entries.',
}

export function logViewerLabels(labels?: Partial<LogViewerLabels>): LogViewerLabels {
  return { ...defaultLabels, ...labels }
}

/** Parses plain multi-line log text into structured `LogEntry` items. */
export function parseLogLines(text: string): LogEntry[] {
  if (!text) return []
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const result: LogEntry[] = []
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]!
    if (!raw && i === lines.length - 1) continue
    const match = /^(?:(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?|\d{2}:\d{2}:\d{2}(?:\.\d+)?)\s+)?(?:\[?(DEBUG|INFO|WARN|WARNING|ERROR|ERR)\]?:?\s+)(.*)$/i.exec(raw)
    if (match) {
      const token = match[2]!.toUpperCase()
      const level: LogLevel = token === 'DEBUG' ? 'debug' : token.startsWith('WARN') ? 'warn' : token.startsWith('ERR') ? 'error' : 'info'
      result.push({
        id: `line-${i + 1}`,
        level,
        ...(match[1] ? { timestamp: match[1] } : {}),
        message: match[3]!,
      })
    } else {
      result.push({ id: `line-${i + 1}`, level: 'info', message: raw })
    }
  }
  return result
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
    if (!levels.has(entry.level)) continue
    if (needle) {
      const hay = foldSearchText(
        `${entry.timestamp ?? ''} ${entry.source ?? ''} ${entry.message} ${entry.details ?? ''}`,
      )
      if (!hay.includes(needle)) continue
    }
    result.push({ entry, index: i })
  }
  return result
}

/** Counts entries per log level. */
export function countLogLevels(entries: readonly LogEntry[]): Record<LogLevel, number> {
  const counts: Record<LogLevel, number> = { debug: 0, info: 0, warn: 0, error: 0 }
  for (const entry of entries) counts[entry.level]++
  return counts
}

function appendHighlightedText(parent: HTMLElement, text: string, query: string): void {
  const trimmed = query.trim()
  if (!trimmed) {
    parent.textContent = text
    return
  }
  // Safe literal case-insensitive highlighting via text nodes and <mark> elements.
  const lower = text.toLocaleLowerCase()
  const target = trimmed.toLocaleLowerCase()
  let pos = 0
  let hit = lower.indexOf(target, pos)
  if (hit === -1) {
    parent.textContent = text
    return
  }
  while (hit !== -1) {
    if (hit > pos) parent.append(document.createTextNode(text.slice(pos, hit)))
    const mark = document.createElement('mark')
    mark.className = 'log-viewer-mark'
    mark.textContent = text.slice(hit, hit + target.length)
    parent.append(mark)
    pos = hit + target.length
    hit = lower.indexOf(target, pos)
  }
  if (pos < text.length) parent.append(document.createTextNode(text.slice(pos)))
}

export class LogViewerController {
  private activeLevels: Set<LogLevel> | undefined
  private localQuery: string | undefined
  private localFollow: boolean | undefined
  private expandedDetails = new Set<string>()
  private hasUnseen = false
  private lastEntryCount = 0
  private connected = false
  private copyController: CopyController | undefined
  private copyState: 'idle' | 'pending' | 'copied' | 'error' = 'idle'
  private reducedMotion = false
  private stopMotion: (() => void) | undefined

  private searchInput: HTMLInputElement | undefined
  private clearBtn: HTMLButtonElement | undefined
  private levelButtons = new Map<LogLevel, HTMLButtonElement>()
  private followBtn: HTMLButtonElement | undefined
  private copyBtn: HTMLButtonElement | undefined
  private summaryEl: HTMLElement | undefined
  private viewportEl: HTMLElement | undefined
  private listEl: HTMLElement | undefined
  private jumpBtn: HTMLButtonElement | undefined
  private statusEl: HTMLElement | undefined
  private lastFiltered: { entry: LogEntry; index: number }[] = []

  constructor(
    private readonly rootEl: HTMLElement,
    private readonly readOptions: () => LogViewerOptions,
  ) {}

  connect(): void {
    if (this.connected) return
    this.connected = true
    const mq = createMediaQuery(reducedMotionQuery)
    this.reducedMotion = mq.getSnapshot()
    this.stopMotion = mq.subscribe(matches => { this.reducedMotion = matches })
    this.buildShell()
    this.sync()
  }

  disconnect(): void {
    if (!this.connected) return
    this.connected = false
    this.stopMotion?.()
    this.stopMotion = undefined
    this.copyController?.dispose()
    this.copyController = undefined
  }

  private getEntries(): readonly LogEntry[] {
    const opts = this.readOptions()
    if (opts.entries !== undefined) return opts.entries
    if (opts.text !== undefined) return parseLogLines(opts.text)
    return []
  }

  private getLevels(): Set<LogLevel> {
    const opts = this.readOptions()
    if (opts.levels !== undefined) return new Set(opts.levels)
    if (!this.activeLevels) {
      this.activeLevels = new Set(opts.defaultLevels ?? ALL_LOG_LEVELS)
    }
    return this.activeLevels
  }

  private getQuery(): string {
    const opts = this.readOptions()
    if (opts.query !== undefined) return opts.query
    if (this.localQuery === undefined) this.localQuery = opts.defaultQuery ?? ''
    return this.localQuery
  }

  private getFollow(): boolean {
    const opts = this.readOptions()
    if (opts.follow !== undefined) return opts.follow
    if (this.localFollow === undefined) this.localFollow = opts.defaultFollow ?? true
    return this.localFollow
  }

  private setFollow(next: boolean, announce = true): void {
    const opts = this.readOptions()
    if (opts.follow === undefined) this.localFollow = next
    opts.onFollowChange?.(next)
    if (next) {
      this.hasUnseen = false
      this.scrollToBottom()
    }
    if (announce) {
      const labels = logViewerLabels(opts.labels)
      this.announce(next ? labels.followingEnabled : labels.followingPaused)
    }
    this.syncControls()
  }

  private toggleLevel(level: LogLevel): void {
    const opts = this.readOptions()
    const next = new Set(this.getLevels())
    if (next.has(level)) next.delete(level)
    else next.add(level)
    const ordered = ALL_LOG_LEVELS.filter(l => next.has(l))
    if (opts.levels === undefined) this.activeLevels = next
    opts.onLevelsChange?.(ordered)
    this.sync()
  }

  private setQuery(value: string): void {
    const opts = this.readOptions()
    if (opts.query === undefined) this.localQuery = value
    opts.onQueryChange?.(value)
    this.sync()
  }

  private scrollToBottom(): void {
    if (!this.viewportEl) return
    const target = Math.max(0, this.viewportEl.scrollHeight - this.viewportEl.clientHeight)
    if (typeof this.viewportEl.scrollTo === 'function' && !this.reducedMotion) {
      this.viewportEl.scrollTo({ top: target })
    }
    this.viewportEl.scrollTop = target
  }

  private announce(message: string): void {
    if (!this.statusEl) return
    this.statusEl.textContent = ''
    this.statusEl.textContent = message
  }

  private buildShell(): void {
    this.rootEl.replaceChildren()
    const toolbar = document.createElement('div')
    toolbar.className = 'log-viewer-toolbar'

    const levelsGroup = document.createElement('div')
    levelsGroup.className = 'log-viewer-levels'
    levelsGroup.setAttribute('role', 'group')

    this.levelButtons.clear()
    for (const level of ALL_LOG_LEVELS) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'log-viewer-level-btn'
      btn.dataset.level = level
      btn.addEventListener('click', () => this.toggleLevel(level))
      this.levelButtons.set(level, btn)
      levelsGroup.append(btn)
    }

    const searchWrap = document.createElement('div')
    searchWrap.className = 'log-viewer-search'
    const searchInput = document.createElement('input')
    searchInput.type = 'search'
    searchInput.className = 'log-viewer-search-input'
    searchInput.addEventListener('input', () => this.setQuery(searchInput.value))
    const clearBtn = document.createElement('button')
    clearBtn.type = 'button'
    clearBtn.className = 'log-viewer-clear'
    clearBtn.textContent = '×'
    clearBtn.hidden = true
    clearBtn.addEventListener('click', () => {
      this.setQuery('')
      searchInput.focus()
    })
    searchWrap.append(searchInput, clearBtn)

    const actions = document.createElement('div')
    actions.className = 'log-viewer-actions'

    const summary = document.createElement('span')
    summary.className = 'log-viewer-summary'

    const followBtn = document.createElement('button')
    followBtn.type = 'button'
    followBtn.className = 'log-viewer-follow'
    followBtn.addEventListener('click', () => this.setFollow(!this.getFollow()))

    const copyBtn = document.createElement('button')
    copyBtn.type = 'button'
    copyBtn.className = 'log-viewer-copy'
    copyBtn.addEventListener('click', () => this.copyController?.copy())

    actions.append(summary, followBtn, copyBtn)
    toolbar.append(levelsGroup, searchWrap, actions)

    const viewport = document.createElement('div')
    viewport.className = 'log-viewer-viewport'
    viewport.tabIndex = 0
    viewport.addEventListener('scroll', () => {
      if (!viewport.scrollHeight) return
      const distanceFromBottom = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop
      if (distanceFromBottom > 24 && this.getFollow()) {
        this.setFollow(false, false)
      }
    })

    const list = document.createElement('div')
    list.className = 'log-viewer-list'
    list.setAttribute('role', 'log')
    list.setAttribute('aria-live', 'off')
    viewport.append(list)

    const jumpBtn = document.createElement('button')
    jumpBtn.type = 'button'
    jumpBtn.className = 'log-viewer-jump'
    jumpBtn.hidden = true
    jumpBtn.addEventListener('click', () => this.setFollow(true))

    const status = document.createElement('div')
    status.className = 'log-viewer-status'
    status.setAttribute('role', 'status')
    status.setAttribute('aria-live', 'polite')

    this.rootEl.append(toolbar, viewport, jumpBtn, status)

    this.searchInput = searchInput
    this.clearBtn = clearBtn
    this.followBtn = followBtn
    this.copyBtn = copyBtn
    this.summaryEl = summary
    this.viewportEl = viewport
    this.listEl = list
    this.jumpBtn = jumpBtn
    this.statusEl = status

    this.copyController = new CopyController({
      text: () => this.lastFiltered
        .map(({ entry }) => [entry.timestamp, `[${entry.level.toUpperCase()}]`, entry.source, entry.message].filter(Boolean).join(' '))
        .join('\n'),
      disabled: () => this.lastFiltered.length === 0,
      onStateChange: state => {
        this.copyState = state
        this.updateCopyButton()
      },
      onCopy: text => {
        const labels = logViewerLabels(this.readOptions().labels)
        this.announce(labels.copied)
        this.readOptions().onCopy?.(text)
      },
      onCopyError: () => {
        const labels = logViewerLabels(this.readOptions().labels)
        this.announce(labels.copyFailed)
      },
    })
  }

  private updateCopyButton(): void {
    if (!this.copyBtn) return
    const labels = logViewerLabels(this.readOptions().labels)
    this.copyBtn.textContent = this.copyState === 'copied' ? labels.copied : this.copyState === 'error' ? labels.copyFailed : labels.copy
    if (this.copyState === 'copied') this.copyBtn.dataset.copied = 'true'
    else delete this.copyBtn.dataset.copied
  }

  private syncControls(): void {
    const opts = this.readOptions()
    const labels = logViewerLabels(opts.labels)
    const follow = this.getFollow()
    if (this.followBtn) {
      this.followBtn.textContent = labels.follow
      this.followBtn.setAttribute('aria-pressed', String(follow))
    }
    if (this.jumpBtn) {
      this.jumpBtn.textContent = labels.jumpToLatest
      this.jumpBtn.hidden = follow || !this.hasUnseen
    }
  }

  sync(): void {
    if (!this.connected || !this.listEl || !this.viewportEl) return
    const opts = this.readOptions()
    const labels = logViewerLabels(opts.labels)
    const entries = this.getEntries()
    const levels = this.getLevels()
    const query = this.getQuery()
    const follow = this.getFollow()
    const counts = countLogLevels(entries)

    const grew = entries.length > this.lastEntryCount
    this.lastEntryCount = entries.length
    if (grew && !follow) this.hasUnseen = true
    if (follow) this.hasUnseen = false

    const regionName = opts.label || labels.region
    this.viewportEl.setAttribute('aria-label', regionName)
    this.viewportEl.dataset.wrap = opts.wrapLines === false ? 'false' : 'true'

    const levelsGroup = this.rootEl.querySelector('.log-viewer-levels')
    levelsGroup?.setAttribute('aria-label', labels.levelsGroup)

    for (const level of ALL_LOG_LEVELS) {
      const btn = this.levelButtons.get(level)!
      btn.setAttribute('aria-pressed', String(levels.has(level)))
      btn.textContent = `${labels[level]} (${counts[level]})`
    }

    if (this.searchInput) {
      if (this.searchInput.value !== query) this.searchInput.value = query
      this.searchInput.setAttribute('aria-label', labels.search)
      this.searchInput.placeholder = labels.searchPlaceholder
    }
    if (this.clearBtn) {
      this.clearBtn.hidden = query.length === 0
      this.clearBtn.setAttribute('aria-label', labels.clearSearch)
    }
    if (this.copyBtn) {
      this.copyBtn.hidden = Boolean(opts.hideCopyButton)
      this.updateCopyButton()
    }

    const filtered = filterLogEntries(entries, levels, query)
    this.lastFiltered = filtered
    this.copyController?.sync()

    if (this.summaryEl) {
      this.summaryEl.textContent = labels.summary(filtered.length, entries.length)
    }

    this.syncControls()

    if (filtered.length === 0) {
      const empty = document.createElement('p')
      empty.className = 'log-viewer-empty'
      empty.textContent = entries.length === 0 ? labels.empty : labels.noMatches
      this.listEl.replaceChildren(empty)
      return
    }

    const showNumbers = opts.showLineNumbers !== false
    const showTimestamps = opts.showTimestamps !== false
    const frag = document.createDocumentFragment()

    for (const { entry, index } of filtered) {
      const key = entry.id ?? String(index)
      const row = document.createElement('div')
      row.className = 'log-viewer-row'
      row.dataset.level = entry.level

      const line = document.createElement('div')
      line.className = 'log-viewer-line'

      if (showNumbers) {
        const num = document.createElement('span')
        num.className = 'log-viewer-number'
        num.setAttribute('aria-hidden', 'true')
        num.textContent = String(index + 1)
        line.append(num)
      }

      if (showTimestamps && entry.timestamp) {
        const time = document.createElement('span')
        time.className = 'log-viewer-time'
        time.textContent = entry.timestamp
        line.append(time)
      }

      const badge = document.createElement('span')
      badge.className = 'log-viewer-badge'
      badge.dataset.level = entry.level
      badge.textContent = labels[entry.level]
      line.append(badge)

      if (entry.source) {
        const src = document.createElement('span')
        src.className = 'log-viewer-source'
        appendHighlightedText(src, entry.source, query)
        line.append(src)
      }

      const msg = document.createElement('span')
      msg.className = 'log-viewer-message'
      appendHighlightedText(msg, entry.message, query)
      line.append(msg)

      if (entry.details) {
        const isOpen = this.expandedDetails.has(key)
        const toggle = document.createElement('button')
        toggle.type = 'button'
        toggle.className = 'log-viewer-details-toggle'
        toggle.setAttribute('aria-expanded', String(isOpen))
        toggle.textContent = isOpen ? labels.hideDetails : labels.showDetails
        toggle.addEventListener('click', () => {
          if (this.expandedDetails.has(key)) this.expandedDetails.delete(key)
          else this.expandedDetails.add(key)
          this.sync()
        })
        line.append(toggle)
      }

      row.append(line)

      if (entry.details && this.expandedDetails.has(key)) {
        const details = document.createElement('pre')
        details.className = 'log-viewer-details'
        appendHighlightedText(details, entry.details, query)
        row.append(details)
      }

      frag.append(row)
    }

    this.listEl.replaceChildren(frag)

    if (follow) {
      this.scrollToBottom()
    }
  }
}
