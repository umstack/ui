import { observeElementSize } from './element-size.js'

export interface ExpandableTextLabels {
  showMore: string
  showLess: string
}

export interface ExpandableTextOptions {
  /** Untrusted plain text to show with a "show more" toggle when it overflows. */
  text: string
  /** Number of visible lines when collapsed. Defaults to 3. */
  lines?: number
  /** Optional deterministic character limit for word-boundary truncation. */
  maxChars?: number
  /** Controlled expanded state. */
  expanded?: boolean
  /** Uncontrolled initial expanded state. Defaults to false. */
  defaultExpanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
  /** Optional context label appended to the toggle's accessible name. */
  label?: string
  labels?: Partial<ExpandableTextLabels>
}

const defaultLabels: ExpandableTextLabels = {
  showMore: 'Show more',
  showLess: 'Show less',
}

export function expandableTextLabels(labels?: Partial<ExpandableTextLabels>): ExpandableTextLabels {
  return { ...defaultLabels, ...labels }
}

/**
 * Truncates text to at most `maxChars` code points, preferring a word boundary,
 * and appends an ellipsis when truncated.
 */
export function truncateExpandableText(text: string, maxChars: number): { text: string; truncated: boolean } {
  const limit = Math.max(1, Math.trunc(maxChars))
  const chars = Array.from(text)
  if (chars.length <= limit) return { text, truncated: false }
  const slice = chars.slice(0, limit).join('')
  const lastSpace = slice.search(/\s+\S*$/)
  const cut = lastSpace > Math.floor(slice.length * 0.4) ? slice.slice(0, lastSpace) : slice.trimEnd()
  return { text: `${cut}…`, truncated: true }
}

/** Heuristic fallback when no browser layout engine is measuring pixel heights (e.g. jsdom/SSR). */
export function estimateTextOverflow(text: string, lines: number): boolean {
  const safeLines = Math.max(1, Math.trunc(lines))
  const normalized = text.replace(/\r\n?/g, '\n')
  const explicitLines = normalized.split('\n')
  if (explicitLines.length > safeLines) return true
  const charsPerLine = 80
  let totalRows = 0
  for (const line of explicitLines) {
    totalRows += Math.max(1, Math.ceil(Array.from(line).length / charsPerLine))
    if (totalRows > safeLines) return true
  }
  return false
}

let nextId = 0

export class ExpandableTextController {
  private localExpanded: boolean | undefined
  private connected = false
  private measuredOverflow: boolean | undefined
  private stopResize: (() => void) | undefined
  private readonly contentId = `um-expandable-text-${++nextId}`

  private contentEl: HTMLElement | undefined
  private toggleBtn: HTMLButtonElement | undefined

  constructor(
    private readonly rootEl: HTMLElement,
    private readonly readOptions: () => ExpandableTextOptions,
  ) {}

  connect(): void {
    if (this.connected) return
    this.connected = true
    this.buildShell()
    this.sync()
    if (this.contentEl) {
      this.stopResize = observeElementSize(this.contentEl, () => this.measure())
    }
  }

  disconnect(): void {
    if (!this.connected) return
    this.connected = false
    this.stopResize?.()
    this.stopResize = undefined
  }

  private buildShell(): void {
    this.rootEl.replaceChildren()
    const content = document.createElement('div')
    content.id = this.contentId
    content.className = 'expandable-text-content'

    const toggle = document.createElement('button')
    toggle.type = 'button'
    toggle.className = 'expandable-text-toggle'
    toggle.setAttribute('aria-controls', this.contentId)
    toggle.addEventListener('click', () => {
      const opts = this.readOptions()
      const next = !this.isExpanded()
      if (opts.expanded === undefined) this.localExpanded = next
      opts.onExpandedChange?.(next)
      this.sync()
      toggle.focus()
    })

    this.rootEl.append(content, toggle)
    this.contentEl = content
    this.toggleBtn = toggle
  }

  private isExpanded(): boolean {
    const opts = this.readOptions()
    if (opts.expanded !== undefined) return opts.expanded
    if (this.localExpanded === undefined) this.localExpanded = Boolean(opts.defaultExpanded)
    return this.localExpanded
  }

  private measure(): void {
    if (!this.contentEl || !this.connected) return
    const opts = this.readOptions()
    if (opts.maxChars !== undefined) return
    if (this.isExpanded()) return
    if (this.contentEl.clientHeight > 0) {
      const overflows = this.contentEl.scrollHeight > this.contentEl.clientHeight + 1
      if (overflows !== this.measuredOverflow) {
        this.measuredOverflow = overflows
        this.updateToggleVisibility()
      }
    }
  }

  private canExpand(): boolean {
    const opts = this.readOptions()
    const text = opts.text ?? ''
    if (!text) return false
    if (opts.maxChars !== undefined) {
      return truncateExpandableText(text, opts.maxChars).truncated
    }
    if (this.measuredOverflow !== undefined) return this.measuredOverflow
    return estimateTextOverflow(text, opts.lines ?? 3)
  }

  private updateToggleVisibility(): void {
    if (!this.toggleBtn) return
    const opts = this.readOptions()
    const labels = expandableTextLabels(opts.labels)
    const expanded = this.isExpanded()
    const expandable = this.canExpand()
    this.toggleBtn.hidden = !expandable
    this.toggleBtn.setAttribute('aria-expanded', String(expanded))
    const text = expanded ? labels.showLess : labels.showMore
    this.toggleBtn.textContent = text
    if (opts.label) {
      this.toggleBtn.setAttribute('aria-label', `${text}: ${opts.label}`)
    } else {
      this.toggleBtn.removeAttribute('aria-label')
    }
  }

  sync(): void {
    if (!this.connected || !this.contentEl || !this.toggleBtn) return
    const opts = this.readOptions()
    const text = opts.text ?? ''
    const lines = Math.max(1, Math.trunc(opts.lines ?? 3))
    const expanded = this.isExpanded()

    this.rootEl.dataset.expanded = String(expanded)
    this.contentEl.style.setProperty('--expandable-text-lines', String(lines))

    if (opts.maxChars !== undefined) {
      this.measuredOverflow = undefined
      delete this.contentEl.dataset.clamped
      const display = expanded ? text : truncateExpandableText(text, opts.maxChars).text
      this.contentEl.textContent = display
    } else {
      this.contentEl.textContent = text
      if (expanded) delete this.contentEl.dataset.clamped
      else this.contentEl.dataset.clamped = 'true'
      if (!expanded && this.contentEl.clientHeight > 0) {
        this.measuredOverflow = this.contentEl.scrollHeight > this.contentEl.clientHeight + 1
      } else if (!expanded) {
        this.measuredOverflow = undefined
      }
    }

    this.updateToggleVisibility()
  }
}
