import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { editTextarea, normalizeLineEnds, readTyped, writeTextarea } from './textarea.js'
import type { TypedText } from './textarea.js'
import type { ValidationBehavior } from './types.js'

export type CodeFieldSeverity = 'error' | 'warning' | 'info'

export interface CodeFieldDiagnostic {
  /** 1-based line number. */
  line: number
  /** Optional 1-based column number. */
  column?: number
  message: string
  severity?: CodeFieldSeverity
}

export interface CodeFieldLabels {
  field: string
  diagnostics: string
  noDiagnostics: string
  errorLabel: string
  warningLabel: string
  infoLabel: string
  lineColumn: (line: number, column: number) => string
  diagnosticItem: (severity: string, line: number, column: number | undefined, message: string) => string
  diagnosticCount: (errors: number, warnings: number) => string
  /** Ends a long list of problems. */
  moreDiagnostics: (count: number) => string
  jumpedTo: (line: number, column: number) => string
  /** Announced on focus when Tab indents, because a keyboard user has to know the way out. */
  tabHint: string
  tabEscaped: string
  required: string
}

export interface CodeFieldOptions {
  value?: string
  defaultValue?: string
  language?: string
  diagnostics?: readonly CodeFieldDiagnostic[]
  rows?: number
  tabSize?: number
  /** Off by default so Tab never traps focus; when enabled, Escape leaves tab capture. */
  indentWithTab?: boolean
  placeholder?: string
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
  labels?: Partial<CodeFieldLabels>
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
}

/** A line with problems. The sign differs for each severity, so colour is not the only difference. */
export interface CodeFieldMarkerView {
  line: number
  severity: CodeFieldSeverity
  sign: string
  count: number
}

export interface CodeFieldDiagnosticView {
  index: number
  line: number
  column: number
  severity: CodeFieldSeverity
  severityText: string
  message: string
  buttonLabel: string
}

export interface CodeFieldView {
  value: string
  language: string | undefined
  lineCount: number
  /** All line numbers as one text. One text node stays fast with thousands of lines. */
  lineNumbers: string
  markers: CodeFieldMarkerView[]
  activeLine: number
  activeColumn: number
  cursorText: string
  /** The first problems. `moreDiagnostics` tells how many are left out. */
  diagnostics: CodeFieldDiagnosticView[]
  moreDiagnostics: string
  errorCount: number
  warningCount: number
  diagnosticSummary: string
  rows: number
  tabSize: number
  placeholder: string
  labels: CodeFieldLabels
  textareaLabel: string | undefined
  textareaLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  invalid: boolean
  behavior: ValidationBehavior
  locked: boolean
  disabled: boolean
  readOnly: boolean
  required: boolean
  status: string
}

export interface CodeFieldBinding {
  onValueChange?: (value: string) => void
  render: () => void
}

const codeFieldLabels = /* @__PURE__ */ labelTable<CodeFieldLabels>(({ t }) => ({
  field: t('codeField.field', 'Code editor'),
  diagnostics: t('codeField.diagnostics', 'Code diagnostics'),
  noDiagnostics: t('codeField.noDiagnostics', 'No problems'),
  errorLabel: t('codeField.errorLabel', 'Error'),
  warningLabel: t('codeField.warningLabel', 'Warning'),
  infoLabel: t('codeField.infoLabel', 'Info'),
  lineColumn: (line, column) => t('codeField.lineColumn', 'Ln {line}, Col {column}', { line, column }),
  diagnosticItem: (severity, line, column, message) => column
    ? t('codeField.diagnosticItem', '{severity}, line {line}, column {column}: {message}', { severity, line, column, message })
    : t('codeField.diagnosticLine', '{severity}, line {line}: {message}', { severity, line, message }),
  diagnosticCount: (errors, warnings) => {
    const parts: string[] = []
    if (errors > 0) parts.push(t('codeField.errorCount', { one: '{count} error', other: '{count} errors' }, { count: errors }))
    if (warnings > 0) parts.push(t('codeField.warningCount', { one: '{count} warning', other: '{count} warnings' }, { count: warnings }))
    return parts.join(', ')
  },
  moreDiagnostics: count => t('codeField.moreDiagnostics', '{count} more. Fix the first ones to see them.', { count }),
  jumpedTo: (line, column) => t('codeField.jumpedTo', 'Moved to line {line}, column {column}.', { line, column }),
  tabHint: t('codeField.tabHint', 'Tab indents the code. Press Escape, then Tab, to leave the editor.'),
  tabEscaped: t('codeField.tabEscaped', 'Tab now moves focus out of the editor.'),
  required: t('codeField.required', 'Enter code.'),
}))

/** A longer list helps nobody and makes every key press slow. F8 still visits all of them. */
const MAX_LISTED = 100

const SEVERITY_SIGN: Readonly<Record<CodeFieldSeverity, string>> = { error: '×', warning: '!', info: 'i' }

const SEVERITY_RANK: Readonly<Record<CodeFieldSeverity, number>> = {
  info: 1,
  warning: 2,
  error: 3,
}

export function countCodeLines(value: string): number {
  if (!value) return 1
  let lines = 1
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) === 10) lines++
  }
  return lines
}

/** Convert a 0-based character offset to 1-based `{ line, column }`. */
export function codeOffsetToPosition(value: string, offset: number): { line: number; column: number } {
  const clamped = Math.max(0, Math.min(offset, value.length))
  let line = 1
  let lastBreak = -1
  for (let i = 0; i < clamped; i++) {
    if (value.charCodeAt(i) === 10) {
      line++
      lastBreak = i
    }
  }
  return { line, column: clamped - lastBreak }
}

/** Convert a 1-based `(line, column)` position to a 0-based character offset. */
export function codePositionToOffset(value: string, line: number, column = 1): number {
  const targetLine = Math.max(1, Math.floor(line))
  const targetColumn = Math.max(1, Math.floor(column))
  let currentLine = 1
  let lineStart = 0
  for (let i = 0; i < value.length && currentLine < targetLine; i++) {
    if (value.charCodeAt(i) === 10) {
      currentLine++
      lineStart = i + 1
    }
  }
  const nextBreak = value.indexOf('\n', lineStart)
  const lineEnd = nextBreak === -1 ? value.length : nextBreak
  return Math.min(lineStart + targetColumn - 1, lineEnd)
}

/** Indent or outdent the selected lines (or insert spaces at caret). */
export function indentCodeSelection(
  value: string,
  start: number,
  end: number,
  tabSize: number,
  outdent: boolean,
): { value: string; selectionStart: number; selectionEnd: number } {
  const safeStart = Math.max(0, Math.min(start, value.length))
  const safeEnd = Math.max(safeStart, Math.min(end, value.length))
  const spaces = ' '.repeat(Math.max(1, Math.min(8, tabSize)))

  if (!outdent && safeStart === safeEnd) {
    const next = `${value.slice(0, safeStart)}${spaces}${value.slice(safeEnd)}`
    return { value: next, selectionStart: safeStart + spaces.length, selectionEnd: safeStart + spaces.length }
  }

  const blockStart = safeStart === 0 ? 0 : value.lastIndexOf('\n', safeStart - 1) + 1
  // A selection that ends at the start of a line does not include that line.
  const lastSelected = safeEnd > safeStart && value[safeEnd - 1] === '\n' ? safeEnd - 1 : safeEnd
  const nextBreak = value.indexOf('\n', lastSelected)
  const blockEnd = nextBreak === -1 ? value.length : nextBreak
  const lines = value.slice(blockStart, blockEnd).split('\n')

  let firstDelta = 0
  let totalDelta = 0
  const updated = lines.map((line, index) => {
    if (!outdent) {
      if (!line) return line
      if (index === 0) firstDelta = spaces.length
      totalDelta += spaces.length
      return `${spaces}${line}`
    }
    let remove = 0
    if (line.startsWith('\t')) remove = 1
    else {
      while (remove < spaces.length && line.charCodeAt(remove) === 32) remove++
    }
    if (index === 0) firstDelta = -remove
    totalDelta -= remove
    return line.slice(remove)
  })

  const next = `${value.slice(0, blockStart)}${updated.join('\n')}${value.slice(blockEnd)}`
  return {
    value: next,
    selectionStart: Math.max(blockStart, safeStart + firstDelta),
    selectionEnd: Math.max(blockStart, safeEnd + totalDelta),
  }
}

/** Framework-independent state for CodeField. */
export class CodeFieldState {
  noValidate = false
  composing = false
  tabBypassed = false
  private readonly id: string
  private options: CodeFieldOptions
  private internalValue: string
  readonly initialValue: string
  typed: TypedText | undefined
  private activeLine = 1
  private activeColumn = 1
  /** Index of the problem that F8 or the list opened, until the caret moves on. */
  private visited: number | undefined
  private numbers = { count: 0, text: '' }
  private touched = false
  private status = ''

  constructor(id: string, options: CodeFieldOptions = {}) {
    this.id = id
    this.options = options
    this.initialValue = normalizeLineEnds(options.value ?? options.defaultValue ?? '')
    this.internalValue = this.initialValue
  }

  private get labels(): CodeFieldLabels {
    return codeFieldLabels(this.options.labels, this.options.i18n)
  }

  get controlled(): boolean { return this.options.value !== undefined }
  get locked(): boolean { return Boolean(this.options.disabled || this.options.readOnly) }
  get value(): string { return this.options.value === undefined ? this.internalValue : normalizeLineEnds(this.options.value) }
  get indentWithTab(): boolean { return Boolean(this.options.indentWithTab) }
  get tabSize(): number { return Math.max(1, Math.min(8, this.options.tabSize ?? 2)) }

  sync(options: CodeFieldOptions): void {
    this.options = options
  }

  setValue(next: string): void {
    this.internalValue = normalizeLineEnds(next)
  }

  /** Follows the caret, and announces the problems of a line when the caret comes to it. */
  setCursor(offset: number, value = this.value): boolean {
    const { line, column } = codeOffsetToPosition(value, offset)
    if (line === this.activeLine && column === this.activeColumn) return false
    if (line !== this.activeLine) {
      this.status = this.sortedDiagnostics.filter(item => item.line === line).map(item => item.buttonLabel).join('. ')
    }
    this.activeLine = line
    this.activeColumn = column
    this.visited = undefined
    return true
  }

  private get lineNumbers(): { count: number; text: string } {
    const count = countCodeLines(this.value)
    if (this.numbers.count !== count) {
      this.numbers = { count, text: Array.from({ length: count }, (_, index) => index + 1).join('\n') }
    }
    return this.numbers
  }

  private get diagnosticViews(): CodeFieldDiagnosticView[] {
    const { labels } = this
    return (this.options.diagnostics ?? []).map((item, index) => {
      const severity = item.severity ?? 'error'
      const severityText = severity === 'error' ? labels.errorLabel : severity === 'warning' ? labels.warningLabel : labels.infoLabel
      const line = Math.max(1, Math.floor(item.line))
      return {
        index,
        line,
        column: Math.max(1, Math.floor(item.column ?? 1)),
        severity,
        severityText,
        message: item.message,
        buttonLabel: labels.diagnosticItem(severityText, line, item.column, item.message),
      }
    })
  }

  private get sortedDiagnostics(): CodeFieldDiagnosticView[] {
    return this.diagnosticViews.sort((a, b) => a.line - b.line || a.column - b.column)
  }

  /** The problem that blocks a native submit. An `errorMessage` from the owner is only shown. */
  get validationMessage(): string {
    if (this.options.required && !this.value.trim()) return this.labels.required
    return ''
  }

  get view(): CodeFieldView {
    const labels = this.labels
    const value = this.value
    const diagnostics = this.diagnosticViews
    const lineNumbers = this.lineNumbers
    const markers = new Map<number, CodeFieldMarkerView>()
    let errorCount = 0
    let warningCount = 0
    for (const { line, severity } of diagnostics) {
      if (severity === 'error') errorCount++
      else if (severity === 'warning') warningCount++
      const marker = markers.get(line)
      if (marker) marker.count++
      if (marker && SEVERITY_RANK[severity] <= SEVERITY_RANK[marker.severity]) continue
      markers.set(line, { line, severity, sign: SEVERITY_SIGN[severity], count: marker?.count ?? 1 })
    }

    const error = this.options.errorMessage || (this.touched && this.options.required && !value.trim() ? labels.required : '')
    const invalid = Boolean(error || errorCount > 0)
    const behavior: ValidationBehavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const textareaLabelledby = this.options.ariaLabelledby ?? (this.options.label ? `${this.id}-label` : undefined)
    const textareaLabel = textareaLabelledby ? undefined : (this.options.ariaLabel ?? labels.field)
    const describedBy = mergeAriaIds(
      this.options.ariaDescribedby,
      this.options.description ? `${this.id}-description` : undefined,
      error ? `${this.id}-error` : undefined,
      // Only the count. The list itself would be read in full on every focus.
      diagnostics.length > 0 ? `${this.id}-summary` : undefined,
    )

    return {
      value,
      language: this.options.language,
      lineCount: lineNumbers.count,
      lineNumbers: lineNumbers.text,
      // A problem below the end of the text has no line to mark.
      markers: [...markers.values()].filter(marker => marker.line <= lineNumbers.count),
      activeLine: this.activeLine,
      activeColumn: this.activeColumn,
      cursorText: labels.lineColumn(this.activeLine, this.activeColumn),
      diagnostics: diagnostics.slice(0, MAX_LISTED),
      moreDiagnostics: diagnostics.length > MAX_LISTED ? labels.moreDiagnostics(diagnostics.length - MAX_LISTED) : '',
      errorCount,
      warningCount,
      diagnosticSummary: diagnostics.length > 0 ? labels.diagnosticCount(errorCount, warningCount) : labels.noDiagnostics,
      rows: this.options.rows ?? 8,
      tabSize: this.tabSize,
      placeholder: this.options.placeholder ?? '',
      labels,
      textareaLabel,
      textareaLabelledby,
      describedBy,
      error,
      invalid,
      behavior,
      locked: this.locked,
      disabled: Boolean(this.options.disabled),
      readOnly: Boolean(this.options.readOnly),
      required: Boolean(this.options.required),
      status: this.status,
    }
  }

  input(next: string): string | undefined {
    if (this.locked) return undefined
    if (next === this.value) return undefined
    if (!this.controlled) this.internalValue = next
    return next
  }

  /** Moves to a problem and returns the offset of the caret there. */
  jumpTo({ index, line, column, message }: CodeFieldDiagnosticView): number {
    const offset = codePositionToOffset(this.value, line, column)
    // The text may have become shorter since it was checked.
    const place = codeOffsetToPosition(this.value, offset)
    this.activeLine = place.line
    this.activeColumn = place.column
    this.visited = index
    this.status = `${this.labels.jumpedTo(place.line, place.column)} ${message}`.trim()
    return offset
  }

  /** The next problem after the caret, or before it, in the order of the text. */
  nextDiagnostic(step: 1 | -1): CodeFieldDiagnosticView | undefined {
    const list = this.sortedDiagnostics
    const at = list.findIndex(({ index }) => index === this.visited)
    if (at >= 0) return list[(at + step + list.length) % list.length]
    const distance = (item: CodeFieldDiagnosticView) => item.line - this.activeLine || item.column - this.activeColumn
    return step === 1
      ? list.find(item => distance(item) >= 0) ?? list[0]
      : list.filter(item => distance(item) < 0).at(-1) ?? list.at(-1)
  }

  announceTabHint(): boolean {
    if (!this.indentWithTab || this.locked) return false
    this.status = this.labels.tabHint
    return true
  }

  escapeTab(): void {
    this.tabBypassed = true
    this.status = this.labels.tabEscaped
  }

  markTouched(): void { this.touched = true }

  reset(): string | undefined {
    this.touched = false
    this.activeLine = 1
    this.activeColumn = 1
    this.visited = undefined
    this.status = ''
    if (this.controlled) return undefined
    const changed = this.internalValue !== this.initialValue
    this.internalValue = this.initialValue
    return changed ? this.initialValue : undefined
  }
}

/** Sync the textarea value, the marks beside the lines, and native validity. */
export function syncCodeField(root: HTMLElement, view: CodeFieldView, state: CodeFieldState): void {
  const textarea = root.querySelector<HTMLTextAreaElement>('.code-field-textarea')
  if (!textarea) return
  if (!state.composing) writeTextarea(textarea, view.value, state.typed)
  textarea.style.tabSize = String(view.tabSize)
  textarea.setCustomValidity(view.behavior === 'native' ? state.validationMessage : '')
  syncGutterScroll(root, textarea)

  const markers = root.querySelector<HTMLElement>('.code-field-markers')
  if (!markers) return
  const wanted = [{ line: view.activeLine, kind: 'active', sign: '' }, ...view.markers.map(({ line, severity, sign }) => ({ line, kind: severity, sign }))]
  while (markers.childElementCount > wanted.length) markers.lastElementChild!.remove()
  for (const [index, { line, kind, sign }] of wanted.entries()) {
    const marker = (markers.children[index] ?? markers.appendChild(document.createElement('span'))) as HTMLElement
    if (marker.dataset.line === String(line) && marker.dataset.kind === kind) continue
    marker.className = 'code-field-marker'
    marker.dataset.line = String(line)
    marker.dataset.kind = kind
    marker.textContent = sign
    marker.style.insetBlockStart = `calc(${line - 1} * var(--code-field-line-height))`
  }
}

function syncGutterScroll(root: HTMLElement, textarea: HTMLTextAreaElement): void {
  const gutter = root.querySelector<HTMLElement>('.code-field-gutter-content')
  if (gutter) gutter.style.translate = `0 ${-textarea.scrollTop}px`
}

/** Shows the line of the caret. A selection made by a script does not scroll a textarea in every browser. */
function revealLine(textarea: HTMLTextAreaElement, line: number): void {
  const height = Number.parseFloat(getComputedStyle(textarea).lineHeight)
  if (!height) return
  const top = (line - 1) * height
  if (top >= textarea.scrollTop && top + height * 2 <= textarea.scrollTop + textarea.clientHeight) return
  textarea.scrollTop = Math.max(0, top - textarea.clientHeight / 2)
}

/** Connect DOM events, scroll sync, diagnostic jumping, optional Tab indent with Escape exit, and form lifecycle. */
export function connectCodeField(root: HTMLElement, state: CodeFieldState, binding: CodeFieldBinding): () => void {
  const controller = new AbortController()
  const { signal } = controller
  const isTextarea = (target: EventTarget | null): target is HTMLTextAreaElement =>
    target instanceof HTMLTextAreaElement && target.classList.contains('code-field-textarea')

  state.composing = false

  const moveCaret = (offset: number) => {
    const textarea = root.querySelector<HTMLTextAreaElement>('.code-field-textarea')
    if (!textarea) return
    textarea.focus()
    textarea.setSelectionRange(offset, offset)
    revealLine(textarea, state.view.activeLine)
    binding.render()
  }

  const readInput = (textarea: HTMLTextAreaElement) => {
    state.typed = readTyped(textarea)
    state.tabBypassed = false
    const next = state.input(textarea.value)
    state.setCursor(textarea.selectionStart, textarea.value)
    if (next !== undefined) binding.onValueChange?.(next)
    binding.render()
  }

  root.addEventListener('click', event => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-code-diagnostic]')
    if (!button || button.disabled) return
    const item = state.view.diagnostics[Number(button.dataset.codeDiagnostic)]
    if (item) moveCaret(state.jumpTo(item))
  }, { signal })

  root.addEventListener('scroll', event => {
    if (isTextarea(event.target)) syncGutterScroll(root, event.target)
  }, { capture: true, passive: true, signal })

  root.addEventListener('focusin', event => {
    if (isTextarea(event.target) && !(event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) && state.announceTabHint()) {
      binding.render()
    }
  }, { signal })

  root.addEventListener('keydown', event => {
    const textarea = event.target
    if (!isTextarea(textarea) || state.composing || event.isComposing) return
    if (event.key === 'F8' && !event.ctrlKey && !event.altKey && !event.metaKey) {
      const item = state.nextDiagnostic(event.shiftKey ? -1 : 1)
      if (!item) return
      event.preventDefault()
      moveCaret(state.jumpTo(item))
      return
    }
    if (!state.indentWithTab || state.locked || state.tabBypassed) return
    if (event.key === 'Escape') {
      event.preventDefault()
      // The same key must not close a dialog around the editor.
      event.stopPropagation()
      state.escapeTab()
      binding.render()
    } else if (event.key === 'Tab' && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault()
      const { selectionStart, selectionEnd } = textarea
      const result = indentCodeSelection(textarea.value, selectionStart, selectionEnd, state.tabSize, event.shiftKey)
      editTextarea(textarea, result.value, result.selectionStart, result.selectionEnd)
      state.typed = readTyped(textarea)
    }
  }, { signal })

  // Fires for keys, pointers and touch handles alike.
  document.addEventListener('selectionchange', () => {
    const { activeElement } = document
    if (isTextarea(activeElement) && root.contains(activeElement) && !state.composing
      && state.setCursor(activeElement.selectionStart, activeElement.value)) binding.render()
  }, { signal })

  root.addEventListener('compositionstart', event => {
    if (isTextarea(event.target)) state.composing = true
  }, { signal })

  root.addEventListener('compositionend', event => {
    if (!isTextarea(event.target)) return
    state.composing = false
    readInput(event.target)
  }, { signal })

  root.addEventListener('input', event => {
    if (isTextarea(event.target) && !state.composing && !(event as InputEvent).isComposing) readInput(event.target)
  }, { signal })

  connectFieldLifecycle(root, signal, {
    leave() {
      state.tabBypassed = false
      state.markTouched()
      binding.render()
    },
    invalid() {
      state.markTouched()
      binding.render()
    },
    reset() {
      const next = state.reset()
      if (next !== undefined) binding.onValueChange?.(next)
      binding.render()
    },
    noValidateChange(noValidate) {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      binding.render()
    },
  })

  return () => controller.abort()
}
