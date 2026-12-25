import type { I18nContextValue } from './i18n/context.js'
import { getNumberFormatter } from './i18n/formatters.js'
import { compareTextsInSteps, compareWords } from './text-diff.js'
import type { ComparedTexts, TextDiff, TextDiffPart } from './text-diff.js'

export type DiffViewerView = 'split' | 'unified'

/** Line and change counts of a finished comparison, or the limit that stopped it. */
export type DiffViewerResult =
  | { status: 'compared'; changes: number; removed: number; added: number }
  | { status: 'too-long'; limit: number }

/** Every string the viewer shows or announces. Override entries to localize it. */
export interface DiffViewerLabels {
  /** Column heading and legend of the old text. */
  before: string
  /** Column heading and legend of the new text. */
  after: string
  /** Heading of a column with line numbers. */
  line: string
  /** Name of the scrollable area. */
  text: string
  /** Read before a removed line and shown in announcements. */
  removedLine: string
  /** Read before an added line and shown in announcements. */
  addedLine: string
  /** Read instead of the text of a removed or added line without text. */
  emptyLine: string
  /** Read instead of changed text that is only spaces. */
  spaces: (count: number) => string
  /** Read around removed words inside a line. */
  removedStart: string
  removedEnd: string
  /** Read around added words inside a line. */
  addedStart: string
  addedEnd: string
  previous: string
  next: string
  /** Name of the group of view buttons. */
  view: string
  split: string
  unified: string
  comparing: string
  same: string
  summary: (counts: { changes: number; removed: number; added: number }) => string
  position: (change: number, changes: number) => string
  showUnchanged: (lines: number) => string
  hideUnchanged: (lines: number) => string
  previousPart: string
  nextPart: string
  part: (part: number, parts: number) => string
  tooLong: (limit: number) => string
}

export interface DiffViewerOptions {
  oldText: string
  newText: string
  /** Names the viewer, such as "Changes in the contract". */
  label?: string
  /** Side by side or one column, owned by the parent. */
  view?: DiffViewerView
  /** Defaults to split, or to unified when the viewer is narrower than 640 pixels. */
  defaultView?: DiffViewerView
  onViewChange?: (view: DiffViewerView) => void
  /** Reports each finished or refused comparison. */
  onCompare?: (result: DiffViewerResult) => void
  /** Unchanged lines shown around each change. Defaults to 3. Infinity never folds. */
  context?: number
  /** Characters allowed in each text. Defaults to 1,000,000. */
  maxLength?: number
  hideViewSwitch?: boolean
  /** Language of the compared texts, when it differs from the language of the labels. */
  textLang?: string
  locale?: string
  labels?: Partial<DiffViewerLabels>
  i18n?: I18nContextValue
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

const defaultLabels: DiffViewerLabels = {
  before: 'Before',
  after: 'After',
  line: 'Line',
  text: 'Compared text',
  removedLine: 'Removed line:',
  addedLine: 'Added line:',
  emptyLine: 'empty',
  spaces: count => plural(count, 'space', 'spaces'),
  removedStart: 'removed:',
  removedEnd: 'end of removed text',
  addedStart: 'added:',
  addedEnd: 'end of added text',
  previous: 'Previous change',
  next: 'Next change',
  view: 'View',
  split: 'Side by side',
  unified: 'One column',
  comparing: 'Comparing…',
  same: 'The texts are the same.',
  summary: ({ changes, removed, added }) =>
    `${plural(changes, 'change', 'changes')}: ${plural(removed, 'line', 'lines')} removed, ${plural(added, 'line', 'lines')} added`,
  position: (change, changes) => `Change ${change} of ${changes}`,
  showUnchanged: lines => `Show ${plural(lines, 'unchanged line', 'unchanged lines')}`,
  hideUnchanged: lines => `Hide ${plural(lines, 'unchanged line', 'unchanged lines')}`,
  previousPart: 'Previous part',
  nextPart: 'Next part',
  part: (part, parts) => `Part ${part} of ${parts}`,
  tooLong: limit => `These texts are too long to compare here. The limit is ${limit.toLocaleString('en-US')} characters for each text.`,
}

export function diffViewerLabels(
  labels?: Partial<DiffViewerLabels>,
  i18n?: I18nContextValue,
  locale?: string,
): DiffViewerLabels {
  if (!i18n) {
    if (!locale) return { ...defaultLabels, ...labels }
    return {
      ...defaultLabels,
      tooLong: limit => `These texts are too long to compare here. The limit is ${getNumberFormatter(locale).format(limit)} characters for each text.`,
      ...labels,
    }
  }
  const resolvedLocale = locale ?? i18n.locale
  return {
    before: labels?.before ?? i18n.t('diffViewer.before', defaultLabels.before),
    after: labels?.after ?? i18n.t('diffViewer.after', defaultLabels.after),
    line: labels?.line ?? i18n.t('diffViewer.line', defaultLabels.line),
    text: labels?.text ?? i18n.t('diffViewer.text', defaultLabels.text),
    removedLine: labels?.removedLine ?? i18n.t('diffViewer.removedLine', defaultLabels.removedLine),
    addedLine: labels?.addedLine ?? i18n.t('diffViewer.addedLine', defaultLabels.addedLine),
    emptyLine: labels?.emptyLine ?? i18n.t('diffViewer.emptyLine', defaultLabels.emptyLine),
    spaces: labels?.spaces ?? (count => i18n.t('diffViewer.spaces', { one: '{count} space', other: '{count} spaces' }, { count })),
    removedStart: labels?.removedStart ?? i18n.t('diffViewer.removedStart', defaultLabels.removedStart),
    removedEnd: labels?.removedEnd ?? i18n.t('diffViewer.removedEnd', defaultLabels.removedEnd),
    addedStart: labels?.addedStart ?? i18n.t('diffViewer.addedStart', defaultLabels.addedStart),
    addedEnd: labels?.addedEnd ?? i18n.t('diffViewer.addedEnd', defaultLabels.addedEnd),
    previous: labels?.previous ?? i18n.t('diffViewer.previous', defaultLabels.previous),
    next: labels?.next ?? i18n.t('diffViewer.next', defaultLabels.next),
    view: labels?.view ?? i18n.t('diffViewer.view', defaultLabels.view),
    split: labels?.split ?? i18n.t('diffViewer.split', defaultLabels.split),
    unified: labels?.unified ?? i18n.t('diffViewer.unified', defaultLabels.unified),
    comparing: labels?.comparing ?? i18n.t('diffViewer.comparing', defaultLabels.comparing),
    same: labels?.same ?? i18n.t('diffViewer.same', defaultLabels.same),
    summary: labels?.summary ?? (({ changes, removed, added }) => i18n.t('diffViewer.summary', '{changes}: {removed} removed, {added} added', {
      changes: i18n.t('diffViewer.changes', { one: '{count} change', other: '{count} changes' }, { count: changes }),
      removed: i18n.t('diffViewer.lines', { one: '{count} line', other: '{count} lines' }, { count: removed }),
      added: i18n.t('diffViewer.lines', { one: '{count} line', other: '{count} lines' }, { count: added }),
    })),
    position: labels?.position ?? ((change, changes) => i18n.t('diffViewer.position', 'Change {change} of {changes}', { change, changes })),
    showUnchanged: labels?.showUnchanged ?? (count => i18n.t('diffViewer.showUnchanged', { one: 'Show {count} unchanged line', other: 'Show {count} unchanged lines' }, { count })),
    hideUnchanged: labels?.hideUnchanged ?? (count => i18n.t('diffViewer.hideUnchanged', { one: 'Hide {count} unchanged line', other: 'Hide {count} unchanged lines' }, { count })),
    previousPart: labels?.previousPart ?? i18n.t('diffViewer.previousPart', defaultLabels.previousPart),
    nextPart: labels?.nextPart ?? i18n.t('diffViewer.nextPart', defaultLabels.nextPart),
    part: labels?.part ?? ((part, parts) => i18n.t('diffViewer.part', 'Part {part} of {parts}', { part, parts })),
    tooLong: labels?.tooLong ?? (limit => i18n.t('diffViewer.tooLong', 'These texts are too long to compare here. The limit is {limit} characters for each text.', {
      limit: getNumberFormatter(resolvedLocale).format(limit),
    })),
  }
}

export type DiffViewerRow =
  | { kind: 'equal'; old: number; new: number }
  /** A side by side row shows both lines. A one-column row shows one and keeps its counterpart for word marks. */
  | { kind: 'change'; change: number; old: number | undefined; new: number | undefined; side: 'both' | 'old' | 'new' }
  /** The key is the first folded line of the old text. */
  | { kind: 'fold'; key: number; count: number; expanded: boolean }

/** Turns a comparison into table rows, with long unchanged runs folded. */
export function diffViewerRows(
  diff: ComparedTexts,
  { view, context, expanded }: { view: DiffViewerView; context: number; expanded: ReadonlySet<number> },
): DiffViewerRow[] {
  const rows: DiffViewerRow[] = []
  let change = 0
  diff.blocks.forEach((block, index) => {
    if (block.kind === 'change') {
      if (view === 'split') {
        for (const pair of block.pairs) rows.push({ kind: 'change', change, old: pair.old, new: pair.new, side: 'both' })
      } else {
        for (const pair of block.pairs) if (pair.old !== undefined) rows.push({ kind: 'change', change, old: pair.old, new: pair.new, side: 'old' })
        for (const pair of block.pairs) if (pair.new !== undefined) rows.push({ kind: 'change', change, old: pair.old, new: pair.new, side: 'new' })
      }
      change++
      return
    }
    const lead = index === 0 ? 0 : context
    const tail = index === diff.blocks.length - 1 ? 0 : context
    const folded = block.count - lead - tail
    // A button in place of one line saves nothing.
    const fold = folded > 1
    const addLines = (from: number, to: number) => {
      for (let line = from; line < to; line++) rows.push({ kind: 'equal', old: block.old + line, new: block.new + line })
    }
    if (!fold) {
      addLines(0, block.count)
      return
    }
    const key = block.old + lead
    const open = expanded.has(key)
    addLines(0, lead)
    rows.push({ kind: 'fold', key, count: folded, expanded: open })
    if (open) addLines(lead, lead + folded)
    addLines(lead + folded, block.count)
  })
  return rows
}

const partRows = 300
const partCharacters = 50_000

/** First row of each part. Only one part is in the page at a time, which bounds the work of layout. */
export function diffViewerParts(diff: ComparedTexts, rows: readonly DiffViewerRow[]): number[] {
  const starts = [0]
  let count = 0, characters = 0
  rows.forEach((row, index) => {
    const length = row.kind === 'fold' ? 0
      : (row.old === undefined ? 0 : diff.oldLines[row.old]!.length) + (row.new === undefined ? 0 : diff.newLines[row.new]!.length)
    if (count > 0 && (count === partRows || characters + length > partCharacters)) {
      starts.push(index)
      count = characters = 0
    }
    count++
    characters += length
  })
  return starts
}

/** Work done before the browser gets a chance to respond. */
const sliceMilliseconds = 10
const announceDelay = 1_000
const narrowWidth = 640
const announcedCharacters = 200
/** Unchanged characters read before a change inside a line. */
const announcedContext = 40

const previousIcon = 'm6 15 6-6 6 6'
const nextIcon = 'm6 9 6 6 6-6'

function create<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag)
  if (className) element.className = `diff-viewer-${className}`
  if (text !== undefined) element.textContent = text
  return element
}

function createButton(className: string, icon?: string): HTMLButtonElement {
  const button = create('button', className)
  button.type = 'button'
  if (icon) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    for (const [name, value] of Object.entries({ 'aria-hidden': 'true', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' })) {
      svg.setAttribute(name, value)
    }
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', icon)
    svg.append(path)
    button.append(svg)
  }
  return button
}

/** Read aloud, but not shown, selected, or copied. */
function hint(text: string, lang?: string): HTMLSpanElement {
  const element = create('span', 'hint', text)
  if (lang) element.lang = lang
  return element
}

/** Names text that a voice would skip. */
function blankText(labels: DiffViewerLabels, text: string): string { return text === '' ? labels.emptyLine : labels.spaces(text.length) }

/** Characters before the first changed word. Both lines share them. */
function unchangedStart(parts: TextDiffPart[]): number { return parts[0] && !parts[0].changed ? parts[0].text.length : 0 }

function sameRow(row: DiffViewerRow, other: DiffViewerRow): boolean {
  if (row.kind === 'fold' || other.kind === 'fold') return row.kind === other.kind && (row as { key: number }).key === (other as { key: number }).key
  return row.old === other.old && row.new === other.new
}

/** Inline label functions are new on every render, so compare what they say. */
function labelsKey(labels: DiffViewerLabels): string {
  return JSON.stringify(Object.values({
    ...labels,
    spaces: labels.spaces(2),
    summary: labels.summary({ changes: 2, removed: 3, added: 5 }),
    position: labels.position(2, 3),
    showUnchanged: labels.showUnchanged(5),
    hideUnchanged: labels.hideUnchanged(5),
    part: labels.part(2, 3),
    tooLong: labels.tooLong(5),
  }))
}

/**
 * Fills an empty element with a text comparison. The adapter renders and names the element;
 * this controller owns everything inside it, so no renderer competes for the rows.
 * Text is only ever written as text, never as HTML.
 * State survives disconnect() and connect().
 */
export class DiffViewerController {
  private readonly toolbar = create('div', 'toolbar')
  private readonly summary = create('p', 'summary')
  private readonly views = create('div', 'views')
  private readonly viewButtons: Record<DiffViewerView, HTMLButtonElement> = { split: createButton('view'), unified: createButton('view') }
  private readonly previous = createButton('previous', previousIcon)
  private readonly next = createButton('next', nextIcon)
  private readonly region = create('div', 'region')
  private readonly pager = create('div', 'pager')
  private readonly previousPart = createButton('part')
  private readonly nextPart = createButton('part')
  private readonly partText = create('span', 'part-text')
  private readonly status = create('div', 'status')

  private connected = false
  private compared: { oldText: string; newText: string; maxLength: number | undefined } | undefined
  private diff: TextDiff | undefined
  private pending: Generator<void, TextDiff, void> | undefined
  private sliceTimer: ReturnType<typeof setTimeout> | undefined
  private announceTimer: ReturnType<typeof setTimeout> | undefined
  private localView: DiffViewerView | undefined
  private drawn: { diff: TextDiff | undefined; view: DiffViewerView; context: number; labels: string; textLang: string | undefined } | undefined
  private rows: DiffViewerRow[] = []
  private parts: number[] = [0]
  private part = 0
  private current: number | undefined
  private readonly expanded = new Set<number>()

  constructor(private readonly root: HTMLElement, private readonly options: () => DiffViewerOptions) {
    this.views.setAttribute('role', 'group')
    this.views.append(this.viewButtons.split, this.viewButtons.unified)
    const actions = create('div', 'actions')
    actions.append(this.views, this.previous, this.next)
    this.toolbar.append(this.summary, actions)
    this.region.setAttribute('role', 'group')
    this.region.tabIndex = 0
    this.pager.append(this.previousPart, this.partText, this.nextPart)
    this.pager.hidden = true
    this.status.setAttribute('aria-live', 'polite')
    this.status.setAttribute('aria-atomic', 'true')

    for (const view of ['split', 'unified'] as const) this.viewButtons[view].addEventListener('click', () => this.requestView(view))
    this.previous.addEventListener('click', () => this.move(-1))
    this.next.addEventListener('click', () => this.move(1))
    this.previousPart.addEventListener('click', () => this.turn(-1))
    this.nextPart.addEventListener('click', () => this.turn(1))
    this.region.addEventListener('click', event => {
      const button = (event.target as Element).closest<HTMLElement>('.diff-viewer-fold')
      if (button) this.toggle(Number(button.dataset.key))
    })
  }

  connect(): void {
    if (this.connected) return
    this.connected = true
    if (this.toolbar.parentNode !== this.root) this.root.replaceChildren(this.toolbar, this.region, this.pager, this.status)
    if (this.localView === undefined) {
      const width = this.root.clientWidth
      this.localView = this.options().defaultView ?? (width > 0 && width < narrowWidth ? 'unified' : 'split')
    }
    this.sync()
    this.schedule()
  }

  disconnect(): void {
    this.connected = false
    clearTimeout(this.sliceTimer)
    clearTimeout(this.announceTimer)
  }

  /** Call after every change of options. Does nothing when nothing relevant changed. */
  sync(): void {
    if (!this.connected) return
    const { oldText, newText, maxLength } = this.options()
    const last = this.compared
    if (!last || last.oldText !== oldText || last.newText !== newText || last.maxLength !== maxLength) {
      this.compared = { oldText, newText, maxLength }
      this.pending = compareTextsInSteps(oldText, newText, { maxLength })
      clearTimeout(this.sliceTimer)
      clearTimeout(this.announceTimer)
      this.status.replaceChildren()
      this.work()
    }
    this.draw()
  }

  private get view(): DiffViewerView { return this.options().view ?? this.localView ?? 'split' }
  private get labels(): DiffViewerLabels {
    const opts = this.options()
    return diffViewerLabels(opts.labels, opts.i18n, opts.locale)
  }

  /** Compares for a few milliseconds. Short texts finish at once, long ones continue in later slices. */
  private work(): void {
    const steps = this.pending
    if (!steps) return
    const deadline = performance.now() + sliceMilliseconds
    let step = steps.next()
    while (!step.done && performance.now() < deadline) step = steps.next()
    if (!step.done) {
      this.schedule()
      return
    }
    const diff = step.value
    // The first result is already in the page when a reader arrives. Later ones appear without a move of focus.
    const announce = this.diff !== undefined || this.drawn !== undefined
    this.pending = undefined
    this.diff = diff
    this.current = undefined
    this.part = 0
    this.expanded.clear()
    this.draw()
    if (announce) {
      // Wait for a pause, so that typing into a compared text is not interrupted by every letter.
      clearTimeout(this.announceTimer)
      this.announceTimer = setTimeout(() => this.announce(this.message()), announceDelay)
    }
    this.options().onCompare?.(diff.status === 'too-long'
      ? { status: 'too-long', limit: diff.limit }
      : { status: 'compared', changes: diff.changes, removed: diff.removed, added: diff.added })
  }

  private schedule(): void {
    clearTimeout(this.sliceTimer)
    if (this.pending && this.connected) this.sliceTimer = setTimeout(() => this.work())
  }

  private draw(): void { this.keepFocus(() => this.drawAll()) }

  /** Drawing can remove or hide the focused button. Focus then stays in the viewer. */
  private keepFocus(draw: () => void): void {
    const focused = (this.root.getRootNode() as Document | ShadowRoot).activeElement
    const inside = this.root.contains(focused)
    const key = inside ? (focused as HTMLElement).dataset.key : undefined
    draw()
    if (!inside || (this.root.contains(focused) && !focused!.closest('[hidden]'))) return
    const fold = key === undefined ? null : this.region.querySelector<HTMLElement>(`.diff-viewer-fold[data-key="${key}"]`)
    ;(fold ?? this.region).focus({ preventScroll: true })
  }

  private drawAll(): void {
    const labels = this.labels
    const { context: requested = 3, label, hideViewSwitch, textLang } = this.options()
    const context = requested >= 0 ? Math.floor(requested) : 3
    const view = this.view
    const diff = this.diff
    if (this.pending) this.region.setAttribute('aria-busy', 'true')
    else this.region.removeAttribute('aria-busy')
    this.views.hidden = hideViewSwitch === true
    this.region.querySelector('table')?.setAttribute('aria-label', label || labels.text)

    const next = { diff, view, context, labels: labelsKey(labels), textLang }
    const last = this.drawn
    if (last && last.diff === next.diff && last.view === view && last.context === context && last.labels === next.labels && last.textLang === textLang) return
    this.drawn = next

    this.views.setAttribute('aria-label', labels.view)
    for (const name of ['split', 'unified'] as const) {
      this.viewButtons[name].textContent = labels[name]
      this.viewButtons[name].setAttribute('aria-pressed', String(name === view))
    }
    this.previous.setAttribute('aria-label', labels.previous)
    this.next.setAttribute('aria-label', labels.next)
    this.previousPart.textContent = labels.previousPart
    this.nextPart.textContent = labels.nextPart
    this.region.setAttribute('aria-label', labels.text)

    const compared = diff?.status === 'compared' ? diff : undefined
    this.toolbar.toggleAttribute('data-empty', !compared?.changes)
    this.previous.hidden = this.next.hidden = !compared?.changes
    if (!compared) {
      this.rows = []
      this.pager.hidden = true
      this.region.replaceChildren(create('p', 'message', this.message()))
      this.summary.textContent = ''
      return
    }
    // Keep the same line in view when only the layout of the rows changes.
    const anchor = last?.diff === diff ? this.rows[this.parts[this.part]!] : undefined
    this.layOut(compared, view, context)
    const row = this.current === undefined ? anchor && this.rows.findIndex(candidate => sameRow(candidate, anchor)) : this.rowOf(this.current)
    this.part = row === undefined || row < 0 ? 0 : this.partOf(row)
    this.drawPart()
    if (this.current !== undefined) this.reveal(this.region.querySelector('[data-current]'))
  }

  private layOut(diff: ComparedTexts, view: DiffViewerView, context: number): void {
    this.rows = diffViewerRows(diff, { view, context, expanded: this.expanded })
    this.parts = diffViewerParts(diff, this.rows)
  }

  private rowOf(change: number): number { return this.rows.findIndex(row => row.kind === 'change' && row.change === change) }

  private partOf(row: number): number {
    let part = this.parts.length - 1
    while (part > 0 && this.parts[part]! > row) part--
    return part
  }

  /** What a reader needs to know about the whole result. */
  private message(): string {
    const { labels, diff } = this
    if (!diff) return labels.comparing
    if (diff.status === 'too-long') return labels.tooLong(diff.limit)
    return diff.changes ? labels.summary({ changes: diff.changes, removed: diff.removed, added: diff.added }) : labels.same
  }

  private drawPart(): void {
    const { diff, labels, view } = this
    if (diff?.status !== 'compared') return
    const table = create('table', 'table')
    table.dataset.view = view
    table.setAttribute('aria-label', this.options().label || labels.text)
    table.append(this.createHead(labels, view))
    const body = table.createTBody()
    const end = this.parts[this.part + 1] ?? this.rows.length
    for (let index = this.parts[this.part]!; index < end; index++) body.append(this.createRow(diff, this.rows[index]!, labels, view))
    this.region.replaceChildren(table)
    this.markCurrent()
    this.pager.hidden = this.parts.length < 2
    this.partText.textContent = labels.part(this.part + 1, this.parts.length)
    this.previousPart.setAttribute('aria-disabled', String(this.part === 0))
    this.nextPart.setAttribute('aria-disabled', String(this.part === this.parts.length - 1))
  }

  private markCurrent(): void {
    const { diff, labels, current } = this
    for (const row of this.region.querySelectorAll<HTMLElement>('tr[data-change]')) {
      const active = current !== undefined && row.dataset.change === String(current)
      row.toggleAttribute('data-current', active)
      const first = active && (row.previousElementSibling as HTMLElement | null)?.dataset.change !== row.dataset.change
      if (first) row.setAttribute('aria-current', 'true')
      else row.removeAttribute('aria-current')
    }
    if (diff?.status !== 'compared') return
    this.summary.textContent = current === undefined ? this.message() : labels.position(current + 1, diff.changes)
  }

  private createHead(labels: DiffViewerLabels, view: DiffViewerView): HTMLTableSectionElement {
    const head = document.createElement('thead')
    const row = head.insertRow()
    const add = (className: string, ...content: (Node | string)[]) => {
      const cell = create('th', className)
      cell.scope = 'col'
      cell.append(...content)
      row.append(cell)
    }
    const sign = (text: string) => {
      const element = create('span', 'sign', text)
      element.setAttribute('aria-hidden', 'true')
      return element
    }
    const number = (side: string) => { add('number', hint(`${labels.line}, ${side}`)) }
    if (view === 'split') {
      number(labels.before)
      add('text', sign('−'), labels.before)
      number(labels.after)
      add('text', sign('+'), labels.after)
    } else {
      number(labels.before)
      number(labels.after)
      const before = create('span', 'legend'), after = create('span', 'legend')
      before.append(sign('−'), labels.before)
      after.append(sign('+'), labels.after)
      add('text', before, ' ', after)
    }
    return head
  }

  private createRow(diff: ComparedTexts, row: DiffViewerRow, labels: DiffViewerLabels, view: DiffViewerView): HTMLTableRowElement {
    const element = document.createElement('tr')
    if (row.kind === 'fold') {
      const cell = element.insertCell()
      cell.colSpan = view === 'split' ? 4 : 3
      cell.className = 'diff-viewer-fold-cell'
      const button = createButton('fold')
      button.dataset.key = String(row.key)
      button.setAttribute('aria-expanded', String(row.expanded))
      button.textContent = row.expanded ? labels.hideUnchanged(row.count) : labels.showUnchanged(row.count)
      cell.append(button)
      return element
    }
    const number = (line: number | undefined) => { element.append(create('td', 'number', line === undefined ? '' : String(line + 1))) }
    const text = (content: string, side?: 'old' | 'new', parts?: TextDiffPart[]) => { element.append(this.createText(labels, content, side, parts)) }
    if (row.kind === 'equal') {
      const line = diff.oldLines[row.old]!
      number(row.old)
      if (view === 'split') text(line)
      number(row.new)
      text(diff.newLines[row.new]!)
      return element
    }
    element.dataset.change = String(row.change)
    const before = row.old === undefined ? undefined : diff.oldLines[row.old]!
    const after = row.new === undefined ? undefined : diff.newLines[row.new]!
    const words = before === undefined || after === undefined ? undefined : compareWords(before, after)
    if (row.side === 'both') {
      number(row.old)
      if (before === undefined) element.append(create('td', 'gap'))
      else text(before, 'old', words?.old)
      number(row.new)
      if (after === undefined) element.append(create('td', 'gap'))
      else text(after, 'new', words?.new)
    } else {
      number(row.side === 'old' ? row.old : undefined)
      number(row.side === 'new' ? row.new : undefined)
      if (row.side === 'old') text(before!, 'old', words?.old)
      else text(after!, 'new', words?.new)
    }
    return element
  }

  private createText(labels: DiffViewerLabels, content: string, side?: 'old' | 'new', parts?: TextDiffPart[]): HTMLTableCellElement {
    const cell = create('td', 'text')
    const { textLang } = this.options()
    if (textLang) cell.lang = textLang
    // A hint inside a text in another language keeps the language of the labels.
    const labelLang = textLang && this.root.closest<HTMLElement>('[lang]')?.lang
    const say = (text: string) => hint(text, labelLang)
    if (!side) {
      cell.textContent = content
      return cell
    }
    const removed = side === 'old'
    cell.dataset.side = side
    const sign = create('span', 'sign', removed ? '−' : '+')
    sign.setAttribute('aria-hidden', 'true')
    cell.append(sign, say(`${removed ? labels.removedLine : labels.addedLine} `))
    if (content.trim() === '') cell.append(content, say(blankText(labels, content)))
    else if (!parts) cell.append(content)
    else {
      for (const part of parts) {
        if (!part.changed) {
          cell.append(part.text)
          continue
        }
        const mark = create(removed ? 'del' : 'ins', 'word')
        const spaces = part.text.trim() === '' ? blankText(labels, part.text) : ''
        mark.append(
          say(` ${removed ? labels.removedStart : labels.addedStart} ${spaces}`),
          part.text,
          say(` ${removed ? labels.removedEnd : labels.addedEnd} `),
        )
        cell.append(mark)
      }
    }
    return cell
  }

  private requestView(view: DiffViewerView): void {
    if (view === this.view) return
    if (this.options().view === undefined) this.localView = view
    this.draw()
    this.options().onViewChange?.(view)
  }

  /** Goes round at both ends; the announced position tells the reader. */
  private move(step: 1 | -1): void {
    const { diff, labels } = this
    if (diff?.status !== 'compared' || !diff.changes) return
    this.current = this.current === undefined ? (step === 1 ? 0 : diff.changes - 1) : (this.current + step + diff.changes) % diff.changes
    const row = this.rowOf(this.current)
    const part = this.partOf(row)
    if (part === this.part) this.markCurrent()
    else {
      this.part = part
      this.drawPart()
    }
    this.reveal(this.region.querySelector('[data-current]'))
    this.announce(`${labels.position(this.current + 1, diff.changes)}. `, ...this.describe(diff, row, labels))
  }

  /** The changed text, so that a reader does not have to leave the button to hear it. */
  private describe(diff: ComparedTexts, start: number, labels: DiffViewerLabels): Node[] {
    const texts: { old?: string; new?: string } = {}
    const add = (side: 'old' | 'new', line: string, offset: number) => {
      const text = texts[side]
      if (text !== undefined && text.length >= announcedCharacters) return
      // A change late in a long line would otherwise not be heard.
      const from = offset > announcedCharacters / 2 ? line.lastIndexOf(' ', offset - announcedContext) + 1 : 0
      const excerpt = `${from ? '…' : ''}${line.slice(from, from + announcedCharacters)}`
      texts[side] = text === undefined ? excerpt : `${text} ${excerpt}`
    }
    for (let index = start; index < this.rows.length; index++) {
      const row = this.rows[index]!
      if (row.kind !== 'change' || row.change !== this.current) break
      const before = row.old === undefined ? undefined : diff.oldLines[row.old]!
      const after = row.new === undefined ? undefined : diff.newLines[row.new]!
      const words = before === undefined || after === undefined ? undefined : compareWords(before, after)
      const offset = words ? Math.min(unchangedStart(words.old), unchangedStart(words.new)) : 0
      if (before !== undefined && row.side !== 'new') add('old', before, offset)
      if (after !== undefined && row.side !== 'old') add('new', after, offset)
      if ((texts.old?.length ?? 0) >= announcedCharacters && (texts.new?.length ?? 0) >= announcedCharacters) break
    }
    const { textLang } = this.options()
    return (['old', 'new'] as const).flatMap(side => {
      const text = texts[side]
      if (text === undefined) return []
      const content = document.createElement('span')
      const blank = text.trim() === ''
      if (textLang && !blank) content.lang = textLang
      content.textContent = blank ? blankText(labels, text)
        : text.slice(0, announcedCharacters) + (text.length > announcedCharacters ? '…' : '')
      return [document.createTextNode(`${side === 'old' ? labels.removedLine : labels.addedLine} `), content, document.createTextNode('. ')]
    })
  }

  private turn(step: 1 | -1): void {
    const part = this.part + step
    if (part < 0 || part >= this.parts.length) return
    this.part = part
    this.drawPart()
    this.region.scrollTop = 0
    this.announce(this.partText.textContent ?? '')
  }

  private toggle(key: number): void {
    const { diff, drawn } = this
    if (diff?.status !== 'compared' || !drawn) return
    if (!this.expanded.delete(key)) this.expanded.add(key)
    this.layOut(diff, drawn.view, drawn.context)
    const row = this.rows.findIndex(candidate => candidate.kind === 'fold' && candidate.key === key)
    this.part = this.partOf(row)
    this.drawPart()
    this.region.querySelector<HTMLElement>(`.diff-viewer-fold[data-key="${key}"]`)?.focus({ preventScroll: true })
  }

  /** Scrolls the region only, so that the buttons stay under the pointer. */
  private reveal(row: Element | null): void {
    if (!row) return
    const region = this.region.getBoundingClientRect()
    const target = row.getBoundingClientRect()
    // The heading stays on top of the rows.
    const heading = this.region.querySelector('thead')?.getBoundingClientRect().height ?? 0
    this.region.scrollTop += target.top - region.top - Math.max(heading, (region.height - target.height) / 3)
  }

  private announce(...content: (Node | string)[]): void {
    clearTimeout(this.announceTimer)
    const previous = this.status.textContent
    this.status.replaceChildren(...content)
    // A live region is silent when its text stays the same, such as after a second press with a single change.
    if (previous && previous === this.status.textContent) this.status.append('\u00a0')
  }
}
