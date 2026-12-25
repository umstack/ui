import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { observeElementSize } from './element-size.js'
import { h } from './view.js'
import type { View } from './view.js'
import { ViewController } from './view-controller.js'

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
  /** Language of the texts. Adapters pass the one from the nearest provider. */
  i18n?: I18nContextValue
}

export const expandableTextLabels = /* @__PURE__ */ labelTable<ExpandableTextLabels>(({ t }) => ({
  showMore: t('expandableText.showMore', 'Show more'),
  showLess: t('expandableText.showLess', 'Show less'),
}))

/** Characters as a reader sees them, so that an emoji of several parts is never cut. */
function firstCharacters(text: string, limit: number): string {
  if (text.length <= limit) return text
  if (typeof Intl === 'undefined' || !('Segmenter' in Intl)) return Array.from(text.slice(0, limit * 2)).slice(0, limit).join('')
  let count = 0
  for (const { index } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)) {
    if (count++ === limit) return text.slice(0, index)
  }
  return text
}

/**
 * Shortens text to at most `maxChars` characters, preferably at a word boundary, and adds an ellipsis.
 */
export function truncateExpandableText(text: string, maxChars: number): { text: string; truncated: boolean } {
  const limit = Math.max(1, Math.trunc(maxChars) || 1)
  const slice = firstCharacters(text, limit)
  if (slice.length === text.length) return { text, truncated: false }
  let cut = slice.length
  while (cut > 0 && !/\s/.test(slice[cut - 1]!)) cut--
  const kept = cut > slice.length * 0.4 ? slice.slice(0, cut) : slice
  return { text: `${kept.trimEnd()}…`, truncated: true }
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

interface ExpandableState {
  expanded: boolean
  /** Whether the text is longer than the visible lines. Undefined before the browser measured it. */
  overflows?: boolean
  /** The browser can find the hidden text and then open it. */
  findable?: boolean
}

function isLimited(options: ExpandableTextOptions): boolean {
  return options.maxChars !== undefined
}

/**
 * The first content of an ExpandableText, for a server or the first render. `contentId` connects the button
 * to the text and must be the same on both sides.
 */
export function expandableTextView(
  options: ExpandableTextOptions,
  contentId: string,
  state: ExpandableState = { expanded: options.expanded ?? Boolean(options.defaultExpanded) },
): View {
  const labels = expandableTextLabels(options.labels, options.i18n)
  const text = options.text ?? ''
  const { expanded } = state
  const short = isLimited(options) ? truncateExpandableText(text, options.maxChars!) : undefined
  const canExpand = text !== '' && (short ? short.truncated : state.overflows ?? estimateTextOverflow(text, options.lines ?? 3))
  const toggleText = expanded ? labels.showLess : labels.showMore
  const shownLength = short?.truncated ? short.text.length - 1 : text.length
  return {
    attributes: { 'data-expanded': String(expanded) },
    children: [
      h(
        'div',
        {
          class: 'expandable-text-content', id: contentId,
          'data-clamped': short || expanded ? undefined : 'true',
          style: `--expandable-text-lines: ${Math.max(1, Math.trunc(options.lines ?? 3) || 3)}`,
        },
        ...(short?.truncated && !expanded
          ? [
              h('span', { class: 'expandable-text-start' }, text.slice(0, shownLength)),
              h('span', { class: 'expandable-text-ellipsis' }, '…'),
              // The whole text is in the page, also from a server, but not on the screen or for a screen reader.
              h('span', { class: 'expandable-text-rest', hidden: state.findable ? 'until-found' : true }, text.slice(shownLength)),
            ]
          : [text]),
      ),
      h(
        'button',
        {
          type: 'button', class: 'expandable-text-toggle', hidden: !canExpand, 'aria-controls': contentId,
          'aria-expanded': String(expanded), 'aria-label': options.label ? `${toggleText}: ${options.label}` : undefined,
        },
        toggleText,
      ),
    ],
  }
}

let nextId = 0

export class ExpandableTextController extends ViewController<ExpandableTextOptions> {
  private localExpanded: boolean | undefined
  private overflows: boolean | undefined
  private contentId = ''
  private measured = ''

  override connect(): void {
    // Server markup brings its own id.
    this.contentId ||= this.content()?.id || `um-expandable-text-${++nextId}`
    super.connect()
  }

  protected view(): View {
    const options = this.readOptions()
    // A measured result is only true for the same text and number of lines.
    const measured = `${options.lines ?? 3} ${options.text}`
    if (measured !== this.measured) this.overflows = undefined
    this.measured = measured
    return expandableTextView(options, this.contentId, {
      expanded: this.isExpanded(), overflows: this.overflows, findable: 'onbeforematch' in this.root,
    })
  }

  protected override updated(): void {
    this.measure()
  }

  protected listen(signal: AbortSignal): void {
    this.root.addEventListener('click', event => {
      const toggle = (event.target as Element).closest<HTMLElement>('.expandable-text-toggle')
      if (!toggle) return
      const expanded = !this.isExpanded()
      this.setExpanded(expanded)
      // Safari does not focus a button on click.
      toggle.focus({ preventScroll: true })
      // Without this, closing a long text leaves the reader far below it.
      if (!expanded) toggle.scrollIntoView({ block: 'nearest' })
    }, { signal })
    // Find-in-page found the hidden part. With visible lines only, the browser scrolls the clipped text instead.
    this.root.addEventListener('beforematch', () => this.setExpanded(true), { signal })
    this.root.addEventListener('scroll', event => {
      const content = event.target as Element
      if (content !== this.content() || this.isExpanded() || content.scrollTop === 0) return
      content.scrollTop = 0
      this.setExpanded(true)
    }, { signal, capture: true })
    // The element exists after the first update, which follows `listen`.
    queueMicrotask(() => {
      const content = this.content()
      if (signal.aborted || !content) return
      signal.addEventListener('abort', observeElementSize(content, () => this.measure()))
    })
  }

  private content(): HTMLElement | null {
    return this.find('expandable-text-content')
  }

  private isExpanded(): boolean {
    const options = this.readOptions()
    return options.expanded ?? this.localExpanded ?? Boolean(options.defaultExpanded)
  }

  private setExpanded(expanded: boolean): void {
    if (expanded === this.isExpanded()) return
    if (this.readOptions().expanded === undefined) this.localExpanded = expanded
    this.readOptions().onExpandedChange?.(expanded)
    this.sync()
  }

  private measure(): void {
    const content = this.content()
    if (!this.connected || !content || isLimited(this.readOptions()) || this.isExpanded() || content.clientHeight === 0) return
    const overflows = content.scrollHeight > content.clientHeight + 1
    if (overflows === this.overflows) return
    this.overflows = overflows
    this.sync()
  }
}
