import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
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
  jumpedTo: (line: number, column: number) => string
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
}

export interface CodeFieldLineView {
  number: number
  active: boolean
  severity: CodeFieldSeverity | undefined
  diagnosticCount: number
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
  lines: CodeFieldLineView[]
  activeLine: number
  activeColumn: number
  cursorText: string
  diagnostics: CodeFieldDiagnosticView[]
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

const DEFAULT_LABELS: CodeFieldLabels = {
  field: 'Code editor',
  diagnostics: 'Code diagnostics',
  noDiagnostics: 'No problems',
  errorLabel: 'Error',
  warningLabel: 'Warning',
  infoLabel: 'Info',
  lineColumn: (line, column) => `Ln ${line}, Col ${column}`,
  diagnosticItem: (severity, line, column, message) =>
    column ? `${severity}, line ${line}, column ${column}: ${message}` : `${severity}, line ${line}: ${message}`,
  diagnosticCount: (errors, warnings) => {
    const parts: string[] = []
    if (errors > 0) parts.push(`${errors} ${errors === 1 ? 'error' : 'errors'}`)
    if (warnings > 0) parts.push(`${warnings} ${warnings === 1 ? 'warning' : 'warnings'}`)
    return parts.join(', ')
  },
  jumpedTo: (line, column) => `Moved to line ${line}, column ${column}.`,
  tabEscaped: 'Tab now moves focus out of the editor.',
  required: 'Enter code.',
}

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

  const blockStart = value.lastIndexOf('\n', safeStart - 1) + 1
  const nextBreak = value.indexOf('\n', safeEnd)
  const blockEnd = nextBreak === -1 ? value.length : nextBreak
  const lines = value.slice(blockStart, blockEnd).split('\n')

  let firstDelta = 0
  let totalDelta = 0
  const updated = lines.map((line, index) => {
    if (!outdent) {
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
  private readonly initialValue: string
  private activeLine = 1
  private activeColumn = 1
  private diagnosticCursor = -1
  private touched = false
  private status = ''

  constructor(id: string, options: CodeFieldOptions = {}) {
    this.id = id
    this.options = options
    this.initialValue = options.value ?? options.defaultValue ?? ''
    this.internalValue = this.initialValue
  }

  private get labels(): CodeFieldLabels {
    return { ...DEFAULT_LABELS, ...this.options.labels }
  }

  get controlled(): boolean { return this.options.value !== undefined }
  get locked(): boolean { return Boolean(this.options.disabled || this.options.readOnly) }
  get value(): string { return this.controlled ? (this.options.value ?? '') : this.internalValue }
  get indentWithTab(): boolean { return Boolean(this.options.indentWithTab) }
  get tabSize(): number { return Math.max(1, Math.min(8, this.options.tabSize ?? 2)) }

  sync(options: CodeFieldOptions): void {
    this.options = options
  }

  setValue(next: string): void {
    this.internalValue = next
  }

  setCursor(offset: number): boolean {
    const pos = codeOffsetToPosition(this.value, offset)
    if (pos.line === this.activeLine && pos.column === this.activeColumn) return false
    this.activeLine = pos.line
    this.activeColumn = pos.column
    return true
  }

  get validationMessage(): string {
    if (this.options.errorMessage) return this.options.errorMessage
    if (this.options.required && !this.value.trim()) return this.labels.required
    return ''
  }

  get view(): CodeFieldView {
    const labels = this.labels
    const value = this.value
    const rawDiagnostics = this.options.diagnostics ?? []
    const lineCount = Math.max(countCodeLines(value), this.options.rows ?? 1)

    const severityByLine = new Map<number, { severity: CodeFieldSeverity; count: number }>()
    let errorCount = 0
    let warningCount = 0
    const diagnostics: CodeFieldDiagnosticView[] = rawDiagnostics.map((diag, index) => {
      const severity: CodeFieldSeverity = diag.severity ?? 'error'
      if (severity === 'error') errorCount++
      else if (severity === 'warning') warningCount++
      const line = Math.max(1, Math.floor(diag.line))
      const column = Math.max(1, Math.floor(diag.column ?? 1))
      const existing = severityByLine.get(line)
      if (!existing) {
        severityByLine.set(line, { severity, count: 1 })
      } else {
        existing.count++
        if (SEVERITY_RANK[severity] > SEVERITY_RANK[existing.severity]) existing.severity = severity
      }
      const severityText = severity === 'error' ? labels.errorLabel : severity === 'warning' ? labels.warningLabel : labels.infoLabel
      return {
        index,
        line,
        column,
        severity,
        severityText,
        message: diag.message,
        buttonLabel: labels.diagnosticItem(severityText, line, diag.column, diag.message),
      }
    })

    const lines: CodeFieldLineView[] = Array.from({ length: lineCount }, (_, i) => {
      const number = i + 1
      const info = severityByLine.get(number)
      return {
        number,
        active: number === this.activeLine,
        severity: info?.severity,
        diagnosticCount: info?.count ?? 0,
      }
    })

    const error = this.options.errorMessage || (this.touched && this.options.required && !value.trim() ? labels.required : '')
    const invalid = Boolean(error || errorCount > 0)
    const behavior: ValidationBehavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const textareaLabelledby = this.options.ariaLabelledby ?? (this.options.label ? `${this.id}-label` : undefined)
    const textareaLabel = textareaLabelledby ? undefined : (this.options.ariaLabel ?? labels.field)
    const describedBy = mergeAriaIds(
      this.options.ariaDescribedby,
      this.options.description ? `${this.id}-description` : undefined,
      error ? `${this.id}-error` : undefined,
      diagnostics.length > 0 ? `${this.id}-diagnostics` : undefined,
    )

    return {
      value,
      language: this.options.language,
      lines,
      activeLine: this.activeLine,
      activeColumn: this.activeColumn,
      cursorText: labels.lineColumn(this.activeLine, this.activeColumn),
      diagnostics,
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

  announceJump(line: number, column: number): void {
    this.activeLine = line
    this.activeColumn = column
    this.status = this.labels.jumpedTo(line, column)
  }

  nextDiagnostic(step: 1 | -1): CodeFieldDiagnosticView | undefined {
    const list = this.view.diagnostics
    if (list.length === 0) return undefined
    if (this.diagnosticCursor < 0) {
      this.diagnosticCursor = step === 1 ? 0 : list.length - 1
    } else {
      this.diagnosticCursor = (this.diagnosticCursor + step + list.length) % list.length
    }
    return list[this.diagnosticCursor]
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
    this.diagnosticCursor = -1
    this.status = ''
    if (this.controlled) return undefined
    const changed = this.internalValue !== this.initialValue
    this.internalValue = this.initialValue
    return changed ? this.initialValue : undefined
  }
}

/** Sync textarea value, scrollTop on the gutter, and native validity. */
export function syncCodeField(root: HTMLElement, view: CodeFieldView, state?: CodeFieldState): void {
  const textarea = root.querySelector<HTMLTextAreaElement>('.code-field-textarea')
  const gutter = root.querySelector<HTMLElement>('.code-field-gutter')
  if (textarea) {
    if (textarea.value !== view.value && !state?.composing) {
      textarea.value = view.value
    }
    textarea.style.tabSize = String(view.tabSize)
    textarea.setCustomValidity(view.behavior === 'native' ? (state?.validationMessage ?? view.error) : '')
    if (gutter) gutter.scrollTop = textarea.scrollTop
  }
}

/** Connect DOM events, scroll sync, diagnostic jumping, optional Tab indent with Escape exit, and form lifecycle. */
export function connectCodeField(root: HTMLElement, state: CodeFieldState, binding: CodeFieldBinding): () => void {
  const controller = new AbortController()
  const { signal } = controller

  const getTextarea = () => root.querySelector<HTMLTextAreaElement>('.code-field-textarea')

  const jumpToDiagnostic = (line: number, column: number) => {
    const textarea = getTextarea()
    if (!textarea) return
    const offset = codePositionToOffset(textarea.value, line, column)
    state.announceJump(line, column)
    binding.render()
    syncCodeField(root, state.view, state)
    textarea.focus()
    textarea.setSelectionRange(offset, offset)
  }

  const updateCursor = () => {
    const textarea = getTextarea()
    if (!textarea) return
    if (state.setCursor(textarea.selectionStart)) {
      binding.render()
    }
  }

  root.addEventListener('click', event => {
    const target = event.target as Element | null
    if (!target) return

    const diagButton = target.closest<HTMLButtonElement>('[data-code-diagnostic-line]')
    if (diagButton && root.contains(diagButton)) {
      event.preventDefault()
      const line = Number.parseInt(diagButton.dataset.codeDiagnosticLine ?? '1', 10)
      const col = Number.parseInt(diagButton.dataset.codeDiagnosticColumn ?? '1', 10)
      jumpToDiagnostic(line, col)
      return
    }

    if (target.classList.contains('code-field-textarea')) {
      updateCursor()
    }
  }, { signal })

  root.addEventListener('scroll', event => {
    const textarea = event.target as HTMLTextAreaElement | null
    if (!textarea?.classList.contains('code-field-textarea')) return
    const gutter = root.querySelector<HTMLElement>('.code-field-gutter')
    if (gutter) gutter.scrollTop = textarea.scrollTop
  }, { capture: true, signal })

  root.addEventListener('keydown', event => {
    const textarea = (event.target as HTMLElement | null)?.closest<HTMLTextAreaElement>('.code-field-textarea')
    if (!textarea) return

    if (event.key === 'F8') {
      const diag = state.nextDiagnostic(event.shiftKey ? -1 : 1)
      if (diag) {
        event.preventDefault()
        jumpToDiagnostic(diag.line, diag.column)
      }
      return
    }

    if (state.indentWithTab && !state.locked) {
      if (event.key === 'Escape' && !state.tabBypassed) {
        event.preventDefault()
        state.escapeTab()
        binding.render()
        return
      }
      if (event.key === 'Tab' && !state.tabBypassed && !state.composing && !event.isComposing) {
        event.preventDefault()
        const result = indentCodeSelection(
          textarea.value,
          textarea.selectionStart,
          textarea.selectionEnd,
          state.tabSize,
          event.shiftKey,
        )
        const next = state.input(result.value)
        if (next !== undefined) {
          textarea.value = next
          binding.onValueChange?.(next)
        }
        state.setCursor(result.selectionStart)
        binding.render()
        syncCodeField(root, state.view, state)
        textarea.setSelectionRange(result.selectionStart, result.selectionEnd)
      }
    }
  }, { signal })

  root.addEventListener('keyup', event => {
    if ((event.target as Element | null)?.classList.contains('code-field-textarea') && !state.composing) {
      updateCursor()
    }
  }, { signal })

  root.addEventListener('compositionstart', event => {
    if ((event.target as Element | null)?.classList.contains('code-field-textarea')) {
      state.composing = true
    }
  }, { signal })

  root.addEventListener('compositionend', event => {
    const textarea = event.target as HTMLTextAreaElement | null
    if (!textarea?.classList.contains('code-field-textarea')) return
    state.composing = false
    const next = state.input(textarea.value)
    state.setCursor(textarea.selectionStart)
    if (next !== undefined) binding.onValueChange?.(next)
    binding.render()
    syncCodeField(root, state.view, state)
  }, { signal })

  root.addEventListener('input', event => {
    const textarea = event.target as HTMLTextAreaElement | null
    if (!textarea?.classList.contains('code-field-textarea')) return
    if (state.composing || (event as InputEvent).isComposing) return
    const next = state.input(textarea.value)
    state.setCursor(textarea.selectionStart)
    if (next !== undefined) binding.onValueChange?.(next)
    binding.render()
    syncCodeField(root, state.view, state)
  }, { signal })

  connectFieldLifecycle(root, signal, {
    leave() {
      state.tabBypassed = false
      state.markTouched()
      binding.render()
      syncCodeField(root, state.view, state)
    },
    invalid() {
      state.markTouched()
      binding.render()
      syncCodeField(root, state.view, state)
    },
    reset() {
      const next = state.reset()
      if (next !== undefined) binding.onValueChange?.(next)
      binding.render()
      syncCodeField(root, state.view, state)
    },
    noValidateChange(noValidate) {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      binding.render()
      syncCodeField(root, state.view, state)
    },
  })

  return () => controller.abort()
}
