import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import { isApple } from './hotkey.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { writeSafeHtml } from './safe-html.js'
import { matchesShortcut, shortcutText } from './shortcut.js'
import {
  clampRange,
  clearFormats,
  copyRange,
  insertBlocks,
  isCollapsed,
  linkAt,
  moveRange,
  outdentBlock,
  rangeText,
  setLink,
  splitBlock,
  toggleList,
  toggleMark,
} from './text-editor-commands.js'
import type { RichEdit, RichPoint, RichRange } from './text-editor-commands.js'
import {
  blockText,
  CARET_HOLDER,
  mergeRuns,
  parseRichText,
  plainTextToRichTextHtml,
  renderRichText,
  richTextMarks,
  richTextToPlainText,
  richTextValue,
  sanitizeEditorUrl,
  sanitizeRichTextHtml,
} from './text-editor-html.js'
import type { RichBlock } from './text-editor-html.js'
import { moveToolbarFocus } from './toolbar.js'
import type { ValidationBehavior } from './types.js'

export type TextEditorFeature =
  | 'bold'
  | 'italic'
  | 'bulletList'
  | 'orderedList'
  | 'link'
  | 'undo'
  | 'redo'
  | 'clearFormat'

export interface TextEditorLabels {
  /** Fallback accessible name when neither `label` nor `aria-label` is supplied. */
  field: string
  toolbar: string
  bold: string
  italic: string
  bulletList: string
  orderedList: string
  link: string
  undo: string
  redo: string
  clearFormat: string
  linkPanel: string
  linkUrl: string
  linkUrlPlaceholder: string
  linkText: string
  linkTextPlaceholder: string
  linkApply: string
  linkRemove: string
  linkCancel: string
  invalidUrl: string
  required: string
  tooLong: (current: number, max: number) => string
  characters: (current: number, max: number | undefined) => string
  formatApplied: (label: string) => string
  formatRemoved: (label: string) => string
  pasted: string
  undone: string
  redone: string
}

export interface TextEditorOptions {
  /** Controlled HTML value. Sanitized automatically when displayed or submitted. */
  value?: string
  /** Initial HTML value for uncontrolled usage. */
  defaultValue?: string
  /** Toolbar controls to render, in order. */
  features?: readonly TextEditorFeature[]
  placeholder?: string
  maxLength?: number
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  label?: string
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
  description?: string
  errorMessage?: string
  validationBehavior?: ValidationBehavior
  labels?: Partial<TextEditorLabels>
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
}

export interface TextEditorToolbarItem {
  feature: TextEditorFeature
  label: string
  shortText: string
  shortcut: string
  toggle: boolean
  active: boolean
  /** The whole editor is disabled or read-only. */
  disabled: boolean
  /** Nothing to undo or redo now. Render `aria-disabled`, so the button keeps its focus and place. */
  unavailable: boolean
  tabIndex: 0 | -1
}

export interface TextEditorLinkDialogView {
  open: boolean
  url: string
  text: string
  editingExisting: boolean
  error: string
  errorId: string
}

export interface TextEditorView {
  /** Sanitized HTML value submitted by the form and emitted via `onValueChange`. */
  value: string
  plainText: string
  empty: boolean
  characterCount: number
  characterSummary: string
  toolbar: TextEditorToolbarItem[]
  linkDialog: TextEditorLinkDialogView
  placeholder: string
  labels: TextEditorLabels
  surfaceLabel: string | undefined
  surfaceLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  locked: boolean
  disabled: boolean
  readOnly: boolean
  required: boolean
  status: string
}

export interface TextEditorBinding {
  onValueChange?: (value: string) => void
  render: () => void
}

const DEFAULT_FEATURES: readonly TextEditorFeature[] = [
  'bold',
  'italic',
  'bulletList',
  'orderedList',
  'link',
  'undo',
  'redo',
]

const textEditorLabels = /* @__PURE__ */ labelTable<TextEditorLabels>(({ t }) => ({
  field: t('textEditor.field', 'Text editor'),
  toolbar: t('textEditor.toolbar', 'Formatting options'),
  bold: t('textEditor.bold', 'Bold'),
  italic: t('textEditor.italic', 'Italic'),
  bulletList: t('textEditor.bulletList', 'Bulleted list'),
  orderedList: t('textEditor.orderedList', 'Numbered list'),
  link: t('textEditor.link', 'Link'),
  undo: t('textEditor.undo', 'Undo'),
  redo: t('textEditor.redo', 'Redo'),
  clearFormat: t('textEditor.clearFormat', 'Clear formatting'),
  linkPanel: t('textEditor.linkPanel', 'Insert or edit link'),
  linkUrl: t('textEditor.linkUrl', 'Link address'),
  linkUrlPlaceholder: 'https://example.com',
  linkText: t('textEditor.linkText', 'Link text'),
  linkTextPlaceholder: t('textEditor.linkTextPlaceholder', 'Visible text'),
  linkApply: t('textEditor.linkApply', 'Apply link'),
  linkRemove: t('textEditor.linkRemove', 'Remove link'),
  linkCancel: t('textEditor.linkCancel', 'Cancel'),
  invalidUrl: t('textEditor.invalidUrl', 'Enter a valid http, https, mailto, tel, or relative address.'),
  required: t('textEditor.required', 'Enter some text.'),
  tooLong: (current, max) => t('textEditor.tooLong', 'Text is too long ({count} of {max} characters). Shorten it.', { count: current, max }),
  characters: (current, max) => max === undefined
    ? t('textEditor.characters', { one: '{count} characters', other: '{count} characters' }, { count: current })
    : `${current} / ${max}`,
  formatApplied: label => t('textEditor.formatApplied', '{label} applied.', { label }),
  formatRemoved: label => t('textEditor.formatRemoved', '{label} removed.', { label }),
  pasted: t('textEditor.pasted', 'Pasted clean text.'),
  undone: t('textEditor.undone', 'Undone.'),
  redone: t('textEditor.redone', 'Redone.'),
}))

const TOOLBAR_META: Readonly<Record<TextEditorFeature, { shortText: string; shortcut: string; toggle: boolean }>> = {
  bold: { shortText: 'B', shortcut: 'mod+b', toggle: true },
  italic: { shortText: 'I', shortcut: 'mod+i', toggle: true },
  bulletList: { shortText: '•', shortcut: 'mod+shift+8', toggle: true },
  orderedList: { shortText: '1.', shortcut: 'mod+shift+7', toggle: true },
  link: { shortText: 'Link', shortcut: 'mod+k', toggle: true },
  undo: { shortText: '↶', shortcut: 'mod+z', toggle: false },
  redo: { shortText: '↷', shortcut: 'mod+shift+z', toggle: false },
  clearFormat: { shortText: 'Tx', shortcut: '', toggle: false },
}

const HISTORY_LIMIT = 100

const FEATURE_MARKS = { bold: richTextMarks.strong, italic: richTextMarks.em } as const
const FEATURE_LISTS = { bulletList: 'ul', orderedList: 'ol' } as const

interface HistoryEntry {
  value: string
  /** The selection to put back together with the value. */
  range: RichRange | undefined
}

interface AcceptOptions {
  announce?: string
  /** Edits in a row with the same group are one undo step. */
  group?: string
  /** The selection before the edit. */
  before?: RichRange
}

/** Framework-independent state for the shared small rich-text editor. */
export class TextEditorState {
  noValidate = false
  composing = false
  /** Set in the browser, where the shortcut names of the platform are known. */
  live = false
  /** The value that the editing surface shows now, and the element that shows it. */
  shown: { value: string; surface: Element } | undefined
  /** The selection that belongs to a value, so a late render can put it back. */
  caret: HistoryEntry | undefined
  /** The selection that the link panel edits. */
  linkRange: RichRange | undefined
  private readonly id: string
  private options: TextEditorOptions
  private internalValue: string
  private readonly initialValue: string
  /** An edit that the controlled owner has not answered yet. */
  private pendingValue: string | undefined
  private refused: { value: string; entry: HistoryEntry } | undefined
  private undoStack: HistoryEntry[] = []
  private redoStack: HistoryEntry[] = []
  private group: string | undefined
  private grew = false
  private activeFormats: Readonly<Record<string, boolean>> = {}
  private toolbarFocusIndex = 0
  private linkOpen = false
  private linkUrl = ''
  private linkText = ''
  private initialLinkText = ''
  private linkEditingExisting = false
  /** Kept as a question to the labels, so that a new language changes the words of a message that is shown. */
  private linkProblem: ((labels: TextEditorLabels) => string) | undefined
  private touched = false
  private status = ''
  private sanitized: { raw: string; value: string } = { raw: '', value: '' }
  private plain: { value: string; text: string } = { value: '', text: '' }

  constructor(id: string, options: TextEditorOptions = {}) {
    this.id = id
    this.options = options
    this.initialValue = sanitizeRichTextHtml(options.value ?? options.defaultValue ?? '')
    this.internalValue = this.initialValue
  }

  private get linkError(): string { return this.linkProblem ? this.linkProblem(this.labels) : '' }
  private get labels(): TextEditorLabels {
    return textEditorLabels(this.options.labels, this.options.i18n)
  }

  private get features(): readonly TextEditorFeature[] {
    return this.options.features?.length ? this.options.features : DEFAULT_FEATURES
  }

  hasFeature(feature: TextEditorFeature): boolean {
    return this.features.includes(feature)
  }

  get controlled(): boolean {
    return this.options.value !== undefined
  }

  get locked(): boolean {
    return Boolean(this.options.disabled || this.options.readOnly)
  }

  /** A controlled owner has still to accept or refuse the last edit. */
  get pending(): boolean {
    return this.pendingValue !== undefined
  }

  get value(): string {
    const raw = this.options.value
    if (raw === undefined) return this.internalValue
    if (this.sanitized.raw !== raw) this.sanitized = { raw, value: sanitizeRichTextHtml(raw) }
    return this.sanitized.value
  }

  private get plainText(): string {
    const { value } = this
    if (this.plain.value !== value) this.plain = { value, text: richTextToPlainText(value) }
    return this.plain.text
  }

  sync(options: TextEditorOptions): void {
    const previous = this.value
    this.options = options
    const next = this.value
    if (this.pendingValue !== undefined) {
      if (next === previous && next !== this.pendingValue && this.grew) {
        // The owner kept its value, so there is nothing to undo.
        this.refused = { value: this.pendingValue, entry: this.undoStack.pop()! }
      }
      this.pendingValue = undefined
      this.grew = false
    } else if (next !== previous) {
      if (this.refused?.value === next) this.undoStack.push(this.refused.entry)
      else this.clearHistory()
      this.refused = undefined
    }
    if (this.locked) this.closeLinkDialog()
    if (this.toolbarFocusIndex >= this.features.length) this.toolbarFocusIndex = 0
  }

  /** Another value from the owner, not an edit. Undo must not bring the old document back. */
  setValue(nextRaw: string): void {
    const next = sanitizeRichTextHtml(nextRaw)
    if (next === this.internalValue) return
    this.internalValue = next
    this.clearHistory()
  }

  private clearHistory(): void {
    this.undoStack = []
    this.redoStack = []
    this.group = undefined
  }

  /** The problem that blocks a native submit. An `errorMessage` from the owner is only shown. */
  get validationMessage(): string {
    const { length } = this.plainText
    if (this.options.required && !length) return this.labels.required
    if (this.options.maxLength !== undefined && length > this.options.maxLength) {
      return this.labels.tooLong(length, this.options.maxLength)
    }
    return ''
  }

  get view(): TextEditorView {
    const labels = this.labels
    const { value, plainText } = this
    const error = this.options.errorMessage || (this.touched ? this.validationMessage : '')
    const behavior: ValidationBehavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const toolbar: TextEditorToolbarItem[] = this.features.map((feature, index) => {
      const meta = TOOLBAR_META[feature]
      return {
        feature,
        label: labels[feature],
        // The name of the button contains its visible text, unless the app gives the button another name.
        shortText: feature === 'link' ? textEditorLabels(undefined, this.options.i18n).link : meta.shortText,
        shortcut: shortcutText(meta.shortcut, this.live),
        toggle: meta.toggle,
        active: Boolean(this.activeFormats[feature]),
        disabled: this.locked,
        unavailable: (feature === 'undo' && !this.undoStack.length) || (feature === 'redo' && !this.redoStack.length),
        tabIndex: index === this.toolbarFocusIndex ? 0 : -1,
      }
    })

    const surfaceLabelledby = this.options.ariaLabelledby ?? (this.options.label ? `${this.id}-label` : undefined)
    const surfaceLabel = surfaceLabelledby ? undefined : (this.options.ariaLabel ?? labels.field)
    const describedBy = mergeAriaIds(
      this.options.ariaDescribedby,
      this.options.description ? `${this.id}-description` : undefined,
      error ? `${this.id}-error` : undefined,
    )

    return {
      value,
      plainText,
      empty: plainText.length === 0,
      characterCount: plainText.length,
      characterSummary: labels.characters(plainText.length, this.options.maxLength),
      toolbar,
      linkDialog: {
        open: this.linkOpen,
        url: this.linkUrl,
        text: this.linkText,
        editingExisting: this.linkEditingExisting,
        error: this.linkError,
        errorId: `${this.id}-link-error`,
      },
      placeholder: this.options.placeholder ?? '',
      labels,
      surfaceLabel,
      surfaceLabelledby,
      describedBy,
      error,
      behavior,
      locked: this.locked,
      disabled: Boolean(this.options.disabled),
      readOnly: Boolean(this.options.readOnly),
      required: Boolean(this.options.required),
      status: this.status,
    }
  }

  /** Whether an edit of this group starts a new undo step. */
  startsStep(group: string | undefined): boolean {
    // A space ends a word and still belongs to it. The next letter starts another step.
    return !group || !(group === this.group || (group === 'space' && this.group === 'typing'))
  }

  /** Ends the current undo step, for example because the caret moved. */
  endStep(): void {
    this.group = undefined
  }

  /** Commit a user edit, recording undo history and returning the new value if changed. */
  commit(nextRaw: string, options: AcceptOptions = {}): string | undefined {
    if (this.locked) return undefined
    const previous = this.pendingValue ?? this.value
    const next = sanitizeRichTextHtml(nextRaw)
    if (options.announce !== undefined) this.status = options.announce
    if (next === previous) return undefined
    this.refused = undefined
    this.grew = this.startsStep(options.group)
    if (this.grew) {
      this.undoStack.push({ value: previous, range: options.before })
      if (this.undoStack.length > HISTORY_LIMIT) this.undoStack.shift()
    }
    this.redoStack = []
    this.group = options.group
    this.accept(next)
    return next
  }

  private accept(next: string): void {
    if (this.controlled) this.pendingValue = next
    else this.internalValue = next
  }

  private travel(from: HistoryEntry[], to: HistoryEntry[], announce: string): string | undefined {
    if (this.locked) return undefined
    const entry = from.pop()
    if (!entry) return undefined
    to.push({ value: this.value, range: this.caret?.range })
    this.group = undefined
    this.grew = false
    this.status = announce
    this.caret = entry
    this.accept(entry.value)
    return entry.value
  }

  undo(): string | undefined {
    return this.travel(this.undoStack, this.redoStack, this.labels.undone)
  }

  redo(): string | undefined {
    return this.travel(this.redoStack, this.undoStack, this.labels.redone)
  }

  setActiveFormats(formats: Readonly<Record<string, boolean>>): boolean {
    const changed = Object.keys(formats).some(key => Boolean(this.activeFormats[key]) !== formats[key])
    if (changed) this.activeFormats = formats
    return changed
  }

  setToolbarFocusIndex(index: number): void {
    this.toolbarFocusIndex = index
  }

  openLinkDialog(url: string, text: string, editingExisting: boolean): void {
    if (this.locked) return
    this.linkOpen = true
    this.linkUrl = url
    this.linkText = text
    this.initialLinkText = text
    this.linkEditingExisting = editingExisting
    this.linkProblem = undefined
  }

  /** The new text of the link, or undefined when the selected text stays as it is. */
  get newLinkText(): string | undefined {
    return this.linkText === this.initialLinkText && this.linkText ? undefined : this.linkText.trim() || undefined
  }

  updateLinkFields(url: string, text: string): void {
    this.linkUrl = url
    this.linkText = text
    this.linkProblem = undefined
  }

  validateLinkUrl(): string | undefined {
    const safe = sanitizeEditorUrl(this.linkUrl)
    this.linkProblem = safe ? undefined : labels => labels.invalidUrl
    return safe
  }

  closeLinkDialog(): void {
    this.linkOpen = false
    this.linkUrl = ''
    this.linkText = ''
    this.linkProblem = undefined
  }

  markTouched(): void {
    this.touched = true
  }

  reset(): string | undefined {
    this.touched = false
    this.closeLinkDialog()
    this.clearHistory()
    this.status = ''
    // Also drops what the value does not show, such as an empty list.
    this.shown = undefined
    this.caret = undefined
    if (this.controlled) return undefined
    const changed = this.internalValue !== this.initialValue
    this.internalValue = this.initialValue
    return changed ? this.initialValue : undefined
  }
}

/* ── The editing surface as data ────────────────── */

// Characters that Unicode reserves for internal use, so no document contains them.
const START = '\ufdd0'
const END = '\ufdd1'
const EMPTY_SURFACE = '<p><br></p>'

const surfaceOf = (root: HTMLElement) => root.querySelector<HTMLElement>('.text-editor-surface')
const isElement = (node: Node | null | undefined): node is HTMLElement => node?.nodeType === Node.ELEMENT_NODE

/** Moves a point between two blocks into the nearer line, where a caret can stand. */
function enterLine(node: Node, offset: number, atEnd: boolean): [Node, number] {
  while (isElement(node) && node.matches('.text-editor-surface, ul, ol, blockquote') && node.firstChild) {
    const before: Node | undefined = node.childNodes[offset - 1]
    const after: Node | undefined = node.childNodes[offset]
    const next: Node = (atEnd ? before ?? after : after ?? before)!
    if (next.nodeName === 'BR' || !isElement(next)) return [node, offset]
    offset = next === before ? next.childNodes.length : 0
    node = next
  }
  return [node, offset]
}

/** The same place in a deep copy of the surface. */
function mirror(surface: Node, copy: Node, node: Node): Node {
  if (node === surface) return copy
  const parent = mirror(surface, copy, node.parentNode!)
  return parent.childNodes[[...node.parentNode!.childNodes].indexOf(node as ChildNode)]!
}

interface SurfaceContent {
  blocks: RichBlock[]
  /** The selection, when it is inside the surface. */
  range: RichRange | undefined
  /** Formats at the start of the selection. */
  marks: number
}

/** Reads the surface, whatever the browser made of it, into blocks and a selection. */
function readSurface(surface: HTMLElement, range = surfaceRange(surface)): SurfaceContent {
  if (!range) return { blocks: parseRichText(surface.innerHTML), range: undefined, marks: 0 }
  const copy = surface.cloneNode(true)
  const mark = (node: Node, offset: number, char: string) => {
    const point = document.createRange()
    point.setStart(node, offset)
    point.insertNode(document.createTextNode(char))
  }
  const [startNode, startOffset] = enterLine(range.startContainer, range.startOffset, false)
  const [endNode, endOffset] = enterLine(range.endContainer, range.endOffset, !range.collapsed)
  const copiedStart = mirror(surface, copy, startNode)
  // The end first: a mark before it would move it.
  mark(mirror(surface, copy, endNode), endOffset, END)
  mark(copiedStart, startOffset, START)

  let start: RichPoint | undefined
  let end: RichPoint | undefined
  let marks = 0
  const blocks = parseRichText((copy as HTMLElement).innerHTML).map((block, index): RichBlock => {
    let position = 0
    let marked = false
    const runs = block.runs.map(run => {
      let text = ''
      for (const char of run.text) {
        if (char === START) {
          start = { block: index, offset: position }
          marks = run.marks
          marked = true
        } else if (char === END) {
          end = { block: index, offset: position }
          marked = true
        } else {
          text += char
          position += char.length
        }
      }
      return { ...run, text }
    })
    return marked ? { ...block, runs: mergeRuns(runs) } : block
  })
  return { blocks, range: start && clampRange(blocks, { start, end: end ?? start }), marks }
}

function surfaceRange(surface: HTMLElement): Range | undefined {
  const selection = document.getSelection()
  if (!selection?.rangeCount) return undefined
  const range = selection.getRangeAt(0)
  return surface.contains(range.commonAncestorContainer) ? range : undefined
}

/** The DOM position of a point in a surface that `renderRichText` wrote. */
function domPosition(surface: HTMLElement, { block, offset }: RichPoint): [Node, number] {
  const line = surface.querySelectorAll('p, li')[block]
  if (!line) return [surface, surface.childNodes.length]
  let left = offset
  let last: [Node, number] = [line, 0]
  const visit = (parent: Node): [Node, number] | undefined => {
    for (const [index, node] of [...parent.childNodes].entries()) {
      if (node.nodeName === 'UL' || node.nodeName === 'OL') return last
      if (node.nodeType === Node.TEXT_NODE) {
        const { length } = node.nodeValue!
        if (left <= length) return [node, left]
        left -= length
        last = [node, length]
      } else if (node.nodeName === 'BR') {
        if (left === 0) return [parent, index]
        left--
        last = [parent, index + 1]
      } else {
        const found = visit(node)
        if (found) return found
      }
    }
    return undefined
  }
  return visit(line) ?? last
}

function selectRange(surface: HTMLElement, range: RichRange): void {
  const selection = document.getSelection()
  if (!selection) return
  const next = document.createRange()
  next.setStart(...domPosition(surface, range.start))
  next.setEnd(...domPosition(surface, range.end))
  selection.removeAllRanges()
  selection.addRange(next)
}

/** Browsers scroll to the caret when a person types, but not after a selection that a script made. */
function revealCaret(surface: HTMLElement, { end }: RichRange): void {
  surface.querySelectorAll('p, li')[end.block]?.scrollIntoView?.({ block: 'nearest' })
}

const SURFACE_TAGS = new Set(['P', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'STRONG', 'EM', 'U', 'S', 'CODE', 'A', 'BR'])

/** Whether the browser left something else than the allowed elements, such as `<div>` or `<span style>`. */
function isTidy(surface: HTMLElement): boolean {
  for (const node of surface.childNodes) if (!isElement(node) || !/^(?:P|UL|OL|BLOCKQUOTE)$/.test(node.tagName)) return false
  for (const element of surface.querySelectorAll('*')) {
    if (!SURFACE_TAGS.has(element.tagName) || element.hasAttribute('style') || element.hasAttribute('class')) return false
  }
  return surface.firstChild !== null
}

function writeSurface(surface: HTMLElement, blocks: readonly RichBlock[]): void {
  writeSafeHtml(surface, renderRichText(blocks) || EMPTY_SURFACE)
}

function readActiveFormats(surface: HTMLElement): Record<string, boolean> | undefined {
  const range = surfaceRange(surface)
  if (!range) return
  const inside = (node: Node, tag: string) => {
    const found = (isElement(node) ? node : node.parentElement)?.closest(tag)
    return Boolean(found && surface.contains(found))
  }
  // A format is on when all of the selected text has it, as the button would then remove it.
  let nodes: Node[] = []
  if (!range.collapsed) {
    const walker = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      const from = node === range.startContainer ? range.startOffset : 0
      const to = node === range.endContainer ? range.endOffset : node.nodeValue!.length
      if (from < to && range.intersectsNode(node)) nodes.push(node)
    }
  }
  if (!nodes.length) nodes = [enterLine(range.startContainer, range.startOffset, false)[0]]
  const all = (tag: string) => nodes.every(node => inside(node, tag))
  const list = (isElement(nodes[0]!) ? nodes[0] : nodes[0]!.parentElement)?.closest('ul, ol')
  const listTag = list && surface.contains(list) ? list.tagName : ''
  return {
    bold: all('strong, b'),
    italic: all('em, i'),
    bulletList: listTag === 'UL',
    orderedList: listTag === 'OL',
    link: inside(nodes[0]!, 'a'),
  }
}

/** Write live values that attributes do not update: the surface, the form value, and native validity. */
export function syncTextEditor(root: HTMLElement, view: TextEditorView, state: TextEditorState): void {
  syncFormValue(root, view, state)
  const surface = surfaceOf(root)
  // Never replace text under an input method, or before the owner has answered the edit.
  if (surface && !state.composing && !state.pending) {
    if (state.shown?.surface !== surface || state.shown.value !== view.value) {
      const focused = document.activeElement === surface
      const range = !focused ? undefined : state.caret?.value === view.value ? state.caret.range : readSurface(surface).range
      const blocks = parseRichText(view.value)
      writeSurface(surface, blocks)
      if (range) selectRange(surface, clampRange(blocks, range))
      state.shown = { value: view.value, surface }
    }
    const placeholder = view.empty && surface.childElementCount === 1 && surface.firstElementChild!.tagName === 'P'
    surface.dataset.empty = String(placeholder)
  }

  const setInput = (name: string, value: string) => {
    const input = root.querySelector<HTMLInputElement>(`.text-editor-link-${name}`)
    if (input && input.value !== value) input.value = value
  }
  setInput('url', view.linkDialog.url)
  setInput('text', view.linkDialog.text)
}

function syncFormValue(root: HTMLElement, view: TextEditorView, state: TextEditorState): void {
  const hidden = root.querySelector<HTMLInputElement>('.text-editor-value')
  if (hidden && hidden.value !== view.value) hidden.value = view.value
  const validity = root.querySelector<HTMLInputElement>('.text-editor-validity')
  if (!validity) return
  validity.value = view.empty ? '' : 'ok'
  validity.setCustomValidity(view.behavior === 'native' ? state.validationMessage : '')
}

/** Connect DOM events, formatting commands, safe paste and drop, input methods, keyboard shortcuts, and form lifecycle. */
export function connectTextEditor(root: HTMLElement, state: TextEditorState, binding: TextEditorBinding): () => void {
  const controller = new AbortController()
  const { signal } = controller
  /** The part of the text that is being dragged, when the drag started here. */
  let dragged: RichRange | undefined
  let beforeInput: RichRange | undefined

  state.composing = false
  if (!state.live) {
    state.live = true
    if (isApple()) binding.render()
  }

  const finish = (next: string | undefined) => {
    // Native form values are current before the owner hears about the change, as it may submit at once.
    syncFormValue(root, state.view, state)
    if (next !== undefined) binding.onValueChange?.(next)
    binding.render()
  }

  const closeLink = () => {
    const range = state.linkRange
    state.closeLinkDialog()
    binding.render()
    const surface = surfaceOf(root)
    if (!surface) return
    surface.focus()
    if (range) selectRange(surface, range)
  }

  const commandContent = (surface: HTMLElement) => {
    const { blocks, range, marks } = readSurface(surface)
    if (range) return { blocks, range, marks }
    // The editor never had the focus: work at the end, not on the whole text.
    const last = Math.max(0, blocks.length - 1)
    const end = { block: last, offset: blocks[last] ? blockText(blocks[last]).length : 0 }
    return { blocks, range: { start: end, end }, marks: 0 }
  }

  /** Shows and commits the result of a command. */
  const apply = (surface: HTMLElement, edit: RichEdit, before: RichRange, announce?: string) => {
    writeSurface(surface, edit.blocks)
    surface.focus()
    selectRange(surface, edit.range)
    // The caret holder of a waiting format is part of the surface, but not of the value.
    const value = sanitizeRichTextHtml(surface.innerHTML)
    state.shown = { value, surface }
    state.caret = { value, range: edit.range }
    const next = state.commit(value, { announce, before })
    const formats = readActiveFormats(surface)
    if (formats) state.setActiveFormats(formats)
    finish(next)
  }

  const insert = (surface: HTMLElement, blocks: readonly RichBlock[], announce: string) => {
    const content = commandContent(surface)
    const edit = insertBlocks(content.blocks, content.range, blocks)
    apply(surface, edit, content.range, announce)
    revealCaret(surface, edit.range)
  }

  const openLink = (surface: HTMLElement) => {
    const { blocks, range } = commandContent(surface)
    const link = linkAt(blocks, range)
    const existing = link && (isCollapsed(range) || range.end.block === range.start.block && range.end.offset <= link.range.end.offset)
      ? link
      : undefined
    state.linkRange = existing?.range ?? range
    const text = existing?.text ?? rangeText(blocks, range)
    state.openLinkDialog(existing?.href ?? '', text.replace(/\s+/g, ' '), Boolean(existing))
    binding.render()
    queueMicrotask(() => {
      if (signal.aborted) return
      const bar = root.querySelector<HTMLElement>('.text-editor-link-bar')
      // A framework may show the panel later, and a hidden input cannot take the focus.
      if (bar) bar.hidden = false
      root.querySelector<HTMLInputElement>('.text-editor-link-url')?.focus()
    })
  }

  const applyFeature = (feature: TextEditorFeature) => {
    const surface = surfaceOf(root)
    if (!surface || state.locked) return
    state.endStep()
    if (feature === 'undo' || feature === 'redo') {
      const next = feature === 'undo' ? state.undo() : state.redo()
      if (next !== undefined) finish(next)
      return
    }
    if (feature === 'link') {
      openLink(surface)
      return
    }
    const { blocks, range, marks } = commandContent(surface)
    const edit = feature === 'clearFormat'
      ? clearFormats(blocks, range)
      : feature === 'bold' || feature === 'italic'
        ? toggleMark(blocks, range, FEATURE_MARKS[feature], marks)
        : toggleList(blocks, range, FEATURE_LISTS[feature])
    const { labels } = state.view
    apply(surface, edit, range, edit.applied ? labels.formatApplied(labels[feature]) : labels.formatRemoved(labels[feature]))
  }

  const applyLink = (remove: boolean) => {
    const surface = surfaceOf(root)
    if (!surface || state.locked) return
    const url = remove ? undefined : state.validateLinkUrl()
    if (!remove && !url) {
      binding.render()
      root.querySelector<HTMLInputElement>('.text-editor-link-url')?.focus()
      return
    }
    const { blocks } = readSurface(surface)
    const range = clampRange(blocks, state.linkRange ?? commandContent(surface).range)
    const text = remove ? undefined : state.newLinkText ?? (isCollapsed(range) ? url : undefined)
    const edit = setLink(blocks, range, url, text)
    state.closeLinkDialog()
    const { labels } = state.view
    apply(surface, edit, range, remove ? labels.formatRemoved(labels.link) : labels.formatApplied(labels.link))
  }

  // Keep the selection and the focus in the text while the pointer uses the toolbar.
  root.addEventListener('mousedown', event => {
    const target = event.target as Element | null
    if (target?.closest('[data-editor-feature]')) event.preventDefault()
    else if (target?.closest('.text-editor-surface')) state.endStep()
  }, { signal })

  root.addEventListener('click', event => {
    const target = event.target as Element | null
    if (!target) return
    if (target.closest('.text-editor-label')) {
      event.preventDefault()
      surfaceOf(root)?.focus()
      return
    }
    const tool = target.closest<HTMLButtonElement>('[data-editor-feature]')
    if (tool) {
      if (!tool.disabled && tool.getAttribute('aria-disabled') !== 'true') applyFeature(tool.dataset.editorFeature as TextEditorFeature)
      return
    }
    const action = target.closest<HTMLButtonElement>('[data-editor-link-action]')?.dataset.editorLinkAction
    if (action === 'cancel') closeLink()
    else if (action) applyLink(action === 'remove')
  }, { signal })

  root.addEventListener('keydown', event => {
    const target = event.target as HTMLElement | null
    if (!target || event.isComposing || state.composing) return
    if (target.closest('[data-editor-feature]')) {
      moveToolbarFocus(event, root, [...root.querySelectorAll<HTMLButtonElement>('[data-editor-feature]')], index => {
        state.setToolbarFocusIndex(index)
        binding.render()
      })
      return
    }
    if (target.closest('.text-editor-link-bar')) {
      if (event.key === 'Escape') {
        event.preventDefault()
        // Closing the panel must not also close a dialog around the editor.
        event.stopPropagation()
        closeLink()
      } else if (event.key === 'Enter' && target instanceof HTMLInputElement) {
        event.preventDefault()
        applyLink(false)
      }
      return
    }
    if (!target.closest('.text-editor-surface') || state.locked) return
    if (/^(?:Arrow|Home$|End$|Page)/.test(event.key)) state.endStep()
    const feature: TextEditorFeature | undefined = matchesShortcut(event, 'mod+shift+z') || matchesShortcut(event, 'mod+y')
      ? 'redo'
      : (['undo', 'bold', 'italic', 'link', 'bulletList', 'orderedList'] as const)
          .find(name => matchesShortcut(event, TOOLBAR_META[name].shortcut))
    if (!feature) return
    // The browser has its own bold and undo, which know nothing about this editor.
    event.preventDefault()
    if (feature === 'undo' || feature === 'redo' || state.hasFeature(feature)) applyFeature(feature)
  }, { signal })

  root.addEventListener('beforeinput', event => {
    const surface = (event.target as Element | null)?.closest<HTMLElement>('.text-editor-surface')
    if (!surface || state.locked || state.composing || event.isComposing) return
    const type = event.inputType
    if (type === 'historyUndo' || type === 'historyRedo') {
      event.preventDefault()
      applyFeature(type === 'historyUndo' ? 'undo' : 'redo')
      return
    }
    if (type.startsWith('format')) {
      // From a system menu or the touch bar.
      event.preventDefault()
      const feature = type === 'formatBold' ? 'bold' : type === 'formatItalic' ? 'italic' : undefined
      if (feature && state.hasFeature(feature)) applyFeature(feature)
      return
    }
    if (type === 'insertParagraph') {
      // Browsers disagree on what Enter makes, above all in lists and quotes.
      event.preventDefault()
      const { blocks, range } = commandContent(surface)
      const edit = splitBlock(blocks, range)
      state.endStep()
      apply(surface, edit, range)
      revealCaret(surface, edit.range)
      return
    }
    if (type === 'deleteContentBackward') {
      const { blocks, range } = commandContent(surface)
      const block = blocks[range.start.block]
      if (block && isCollapsed(range) && range.start.offset === 0 && (block.list.length || block.quote)) {
        event.preventDefault()
        state.endStep()
        apply(surface, outdentBlock(blocks, range.start.block), range)
        return
      }
    }
    beforeInput = state.startsStep(inputGroup(event)) ? readSurface(surface).range : undefined
  }, { signal })

  const readInput = (surface: HTMLElement, group?: string) => {
    const { blocks, range } = readSurface(surface)
    const value = richTextValue(blocks)
    state.shown = { value, surface }
    state.caret = { value, range }
    if (!isTidy(surface)) {
      writeSurface(surface, blocks)
      if (range) selectRange(surface, range)
    }
    // The saved place of a link is only right for the text it was opened on.
    if (state.view.linkDialog.open) state.closeLinkDialog()
    const next = state.commit(value, { group, before: beforeInput })
    beforeInput = undefined
    const formats = readActiveFormats(surface)
    if (formats) state.setActiveFormats(formats)
    finish(next)
  }

  root.addEventListener('compositionstart', event => {
    const surface = (event.target as Element | null)?.closest<HTMLElement>('.text-editor-surface')
    if (!surface) return
    beforeInput ??= readSurface(surface).range
    state.composing = true
  }, { signal })

  root.addEventListener('compositionend', event => {
    const surface = (event.target as Element | null)?.closest<HTMLElement>('.text-editor-surface')
    if (!surface) return
    state.composing = false
    readInput(surface)
  }, { signal })

  root.addEventListener('input', event => {
    const target = event.target as HTMLElement | null
    if (target?.closest('.text-editor-link-bar')) {
      const field = (name: string) => root.querySelector<HTMLInputElement>(`.text-editor-link-${name}`)?.value ?? ''
      state.updateLinkFields(field('url'), field('text'))
      binding.render()
      return
    }
    const surface = target?.closest<HTMLElement>('.text-editor-surface')
    if (!surface || state.composing || (event as InputEvent).isComposing) return
    readInput(surface, inputGroup(event as InputEvent))
  }, { signal })

  const readTransfer = (data: DataTransfer | null): RichBlock[] => {
    const html = data?.getData('text/html')
    const blocks = html ? parseRichText(html) : []
    // Word and spreadsheets may add HTML that holds only a picture of the text.
    return richTextValue(blocks) ? blocks : parseRichText(plainTextToRichTextHtml(data?.getData('text/plain') ?? ''))
  }

  root.addEventListener('paste', event => {
    const surface = (event.target as Element | null)?.closest<HTMLElement>('.text-editor-surface')
    if (!surface || state.locked) return
    event.preventDefault()
    const blocks = readTransfer(event.clipboardData)
    if (blocks.length) insert(surface, blocks, state.view.labels.pasted)
  }, { signal })

  root.addEventListener('dragstart', event => {
    const surface = (event.target as Node | null)?.parentElement?.closest<HTMLElement>('.text-editor-surface')
      ?? (event.target as Element | null)?.closest?.<HTMLElement>('.text-editor-surface')
    dragged = surface ? readSurface(surface).range : undefined
  }, { signal })
  root.addEventListener('dragend', () => { dragged = undefined }, { signal })

  root.addEventListener('drop', event => {
    const surface = (event.target as Element | null)?.closest<HTMLElement>('.text-editor-surface')
    if (!surface) return
    // Without this the browser inserts the dropped HTML as it is, or opens a dropped file.
    event.preventDefault()
    if (state.locked) return
    const source = dragged
    dragged = undefined
    const place = dropPosition(event)
    const { blocks, range } = place && surface.contains(place.startContainer) ? readSurface(surface, place) : commandContent(surface)
    if (!range) return
    const { labels } = state.view
    if (source && !event.ctrlKey && !event.altKey) {
      const edit = moveRange(blocks, source, range.start, copyRange(blocks, source))
      if (edit) apply(surface, edit, source)
      return
    }
    const content = readTransfer(event.dataTransfer)
    if (content.length) apply(surface, insertBlocks(blocks, range, content), range, labels.pasted)
  }, { signal })

  document.addEventListener('selectionchange', () => {
    const surface = surfaceOf(root)
    if (!surface || state.composing) return
    const formats = readActiveFormats(surface)
    if (formats && state.setActiveFormats(formats)) binding.render()
  }, { signal })

  root.addEventListener('focusin', event => {
    const target = event.target as Element
    // The browser moves the focus to the native control that carries the validity.
    if (target.classList.contains('text-editor-validity')) surfaceOf(root)?.focus()
  }, { signal })

  connectFieldLifecycle(root, signal, {
    leave() {
      state.markTouched()
      state.endStep()
      const surface = surfaceOf(root)
      // Drop the holder of a format that was switched on and never used.
      if (surface?.textContent?.includes(CARET_HOLDER) && !state.composing) state.shown = undefined
      binding.render()
    },
    invalid() {
      state.markTouched()
      binding.render()
    },
    reset() {
      finish(state.reset())
    },
    noValidateChange(noValidate) {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      binding.render()
    },
  })

  return () => controller.abort()
}

/** Groups typing by word and deleting by run, so one undo takes back a sensible amount. */
function inputGroup({ inputType, data }: InputEvent): string | undefined {
  if (inputType === 'insertText') return /^\s$/.test(data ?? '') ? 'space' : 'typing'
  return inputType === 'deleteContentBackward' || inputType === 'deleteContentForward' ? inputType : undefined
}

/** The text position under the pointer. Browsers offer two names for it. */
function dropPosition(event: DragEvent): Range | undefined {
  const position = document.caretPositionFromPoint?.(event.clientX, event.clientY)
  if (position) {
    const range = document.createRange()
    range.setStart(position.offsetNode, position.offset)
    return range
  }
  return document.caretRangeFromPoint?.(event.clientX, event.clientY) ?? undefined
}
