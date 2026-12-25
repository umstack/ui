import { mergeAriaIds } from './a11y.js'
import { inlineArrowStep } from './direction.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import { escapeHtmlAttr, escapeHtmlText, isExternalHttpUrl, sanitizeEditorUrl } from './text-editor-html.js'
import type { ValidationBehavior } from './types.js'

export type MarkdownEditorMode = 'write' | 'preview' | 'split'
export type MarkdownEditorAction = 'bold' | 'italic' | 'heading' | 'link' | 'bulletList' | 'orderedList' | 'quote' | 'code'

export interface MarkdownEditorLabels {
  field: string
  toolbar: string
  modeGroup: string
  write: string
  preview: string
  split: string
  previewRegion: string
  emptyPreview: string
  bold: string
  italic: string
  heading: string
  link: string
  bulletList: string
  orderedList: string
  quote: string
  code: string
  required: string
  modeChanged: (modeLabel: string) => string
}

export interface MarkdownEditorOptions {
  value?: string
  defaultValue?: string
  mode?: MarkdownEditorMode
  defaultMode?: MarkdownEditorMode
  placeholder?: string
  rows?: number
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
  labels?: Partial<MarkdownEditorLabels>
}

export interface MarkdownEditorToolView {
  action: MarkdownEditorAction
  label: string
  shortText: string
  shortcut: string
  disabled: boolean
  tabIndex: 0 | -1
}

export interface MarkdownEditorModeView {
  mode: MarkdownEditorMode
  label: string
  active: boolean
}

export interface MarkdownEditorView {
  value: string
  mode: MarkdownEditorMode
  previewHtml: string
  showWrite: boolean
  showPreview: boolean
  tools: MarkdownEditorToolView[]
  modes: MarkdownEditorModeView[]
  rows: number
  placeholder: string
  labels: MarkdownEditorLabels
  textareaLabel: string | undefined
  textareaLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  behavior: ValidationBehavior
  locked: boolean
  disabled: boolean
  readOnly: boolean
  required: boolean
  maxLength: number | undefined
  status: string
}

export interface MarkdownEditorBinding {
  onValueChange?: (value: string) => void
  onModeChange?: (mode: MarkdownEditorMode) => void
  render: () => void
}

const DEFAULT_LABELS: MarkdownEditorLabels = {
  field: 'Markdown editor',
  toolbar: 'Markdown formatting',
  modeGroup: 'Editor view',
  write: 'Write',
  preview: 'Preview',
  split: 'Split',
  previewRegion: 'Markdown preview',
  emptyPreview: 'Nothing to preview yet.',
  bold: 'Bold',
  italic: 'Italic',
  heading: 'Heading',
  link: 'Link',
  bulletList: 'Bulleted list',
  orderedList: 'Numbered list',
  quote: 'Quote',
  code: 'Code',
  required: 'Enter Markdown content.',
  modeChanged: modeLabel => `${modeLabel} view.`,
}

const TOOL_SPECS: readonly { action: MarkdownEditorAction; shortText: string; shortcut: string }[] = [
  { action: 'bold', shortText: 'B', shortcut: 'Ctrl+B' },
  { action: 'italic', shortText: 'I', shortcut: 'Ctrl+I' },
  { action: 'heading', shortText: 'H', shortcut: '' },
  { action: 'link', shortText: 'Link', shortcut: 'Ctrl+K' },
  { action: 'bulletList', shortText: '•', shortcut: '' },
  { action: 'orderedList', shortText: '1.', shortcut: '' },
  { action: 'quote', shortText: '“', shortcut: '' },
  { action: 'code', shortText: '</>', shortcut: '' },
]

const MODES: readonly MarkdownEditorMode[] = ['write', 'preview', 'split']

/* ── Safe Markdown-to-HTML renderer (zero external deps, escapes all raw HTML) ── */

function renderInlineMarkdown(raw: string): string {
  // Split out inline code spans first so formatting inside backticks stays literal.
  const segments: string[] = []
  let cursor = 0
  const codePattern = /`([^`\n]+)`/g
  let match: RegExpExecArray | null

  const formatPlain = (chunk: string): string => {
    let html = escapeHtmlText(chunk)
    // Links: [label](url) — strictly validated with sanitizeEditorUrl.
    html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, url: string) => {
      const safe = sanitizeEditorUrl(url)
      if (!safe) return label
      const rel = isExternalHttpUrl(safe) ? ' rel="noopener noreferrer"' : ''
      return `<a href="${escapeHtmlAttr(safe)}"${rel}>${label}</a>`
    })
    // Bold (**text** or __text__)
    html = html.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    html = html.replace(/__([^_\n]+)__/g, '<strong>$1</strong>')
    // Italic (*text* or _text_)
    html = html.replace(/(^|[^\w])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    html = html.replace(/(^|[^\w])_([^_\n]+)_/g, '$1<em>$2</em>')
    // Strikethrough (~~text~~)
    html = html.replace(/~~([^~\n]+)~~/g, '<del>$1</del>')
    return html
  }

  while ((match = codePattern.exec(raw)) !== null) {
    if (match.index > cursor) segments.push(formatPlain(raw.slice(cursor, match.index)))
    segments.push(`<code>${escapeHtmlText(match[1]!)}</code>`)
    cursor = match.index + match[0].length
  }
  if (cursor < raw.length) segments.push(formatPlain(raw.slice(cursor)))
  return segments.join('')
}

/**
 * Render Markdown to sanitized HTML. Raw HTML in the input is always escaped,
 * and link targets are checked against the safe URL allowlist.
 */
export function renderMarkdownToSafeHtml(markdown: string): string {
  const normalized = markdown.replace(/\r\n?/g, '\n')
  if (!normalized.trim()) return ''
  const lines = normalized.split('\n')
  const blocks: string[] = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index]!
    if (!line.trim()) {
      index++
      continue
    }

    // Fenced code block
    const fence = /^```([a-zA-Z0-9_-]*)\s*$/.exec(line)
    if (fence) {
      const lang = fence[1] ? ` data-language="${escapeHtmlAttr(fence[1])}"` : ''
      const codeLines: string[] = []
      index++
      while (index < lines.length && !/^```\s*$/.test(lines[index]!)) {
        codeLines.push(lines[index]!)
        index++
      }
      if (index < lines.length) index++
      blocks.push(`<pre><code${lang}>${escapeHtmlText(codeLines.join('\n'))}</code></pre>`)
      continue
    }

    // Horizontal rule
    if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
      blocks.push('<hr>')
      index++
      continue
    }

    // Heading (# .. ######)
    const heading = /^(#{1,6})\s+(.+)$/.exec(line)
    if (heading) {
      const level = heading[1]!.length
      blocks.push(`<h${level}>${renderInlineMarkdown(heading[2]!.trim())}</h${level}>`)
      index++
      continue
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const quoteLines: string[] = []
      while (index < lines.length && /^>\s?/.test(lines[index]!)) {
        quoteLines.push(lines[index]!.replace(/^>\s?/, ''))
        index++
      }
      blocks.push(`<blockquote><p>${quoteLines.map(renderInlineMarkdown).join('<br>')}</p></blockquote>`)
      continue
    }

    // Unordered or task list
    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = []
      while (index < lines.length && /^[-*+]\s+/.test(lines[index]!)) {
        const body = lines[index]!.replace(/^[-*+]\s+/, '')
        const task = /^\[([ xX])\]\s+(.+)$/.exec(body)
        if (task) {
          const checked = task[1]!.toLowerCase() === 'x'
          items.push(`<li data-task="${checked ? 'done' : 'open'}"><span aria-hidden="true">${checked ? '☑' : '☐'}</span> ${renderInlineMarkdown(task[2]!)}</li>`)
        } else {
          items.push(`<li>${renderInlineMarkdown(body)}</li>`)
        }
        index++
      }
      blocks.push(`<ul>${items.join('')}</ul>`)
      continue
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = []
      while (index < lines.length && /^\d+\.\s+/.test(lines[index]!)) {
        const body = lines[index]!.replace(/^\d+\.\s+/, '')
        items.push(`<li>${renderInlineMarkdown(body)}</li>`)
        index++
      }
      blocks.push(`<ol>${items.join('')}</ol>`)
      continue
    }

    // Paragraph (consecutive non-block lines)
    const paragraph: string[] = []
    while (
      index < lines.length
      && lines[index]!.trim()
      && !lines[index]!.startsWith('```')
      && !/^#{1,6}\s+/.test(lines[index]!)
      && !/^>\s?/.test(lines[index]!)
      && !/^[-*+]\s+/.test(lines[index]!)
      && !/^\d+\.\s+/.test(lines[index]!)
      && !/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(lines[index]!)
    ) {
      paragraph.push(lines[index]!)
      index++
    }
    blocks.push(`<p>${paragraph.map(renderInlineMarkdown).join('<br>')}</p>`)
  }

  return blocks.join('')
}

/** Pure selection transform for Markdown toolbar buttons and shortcuts. */
export function applyMarkdownAction(
  text: string,
  start: number,
  end: number,
  action: MarkdownEditorAction,
): { value: string; selectionStart: number; selectionEnd: number } {
  const safeStart = Math.max(0, Math.min(start, text.length))
  const safeEnd = Math.max(safeStart, Math.min(end, text.length))
  const before = text.slice(0, safeStart)
  const selected = text.slice(safeStart, safeEnd)
  const after = text.slice(safeEnd)

  const wrap = (prefix: string, suffix: string, fallback: string) => {
    const inner = selected || fallback
    const value = `${before}${prefix}${inner}${suffix}${after}`
    return {
      value,
      selectionStart: safeStart + prefix.length,
      selectionEnd: safeStart + prefix.length + inner.length,
    }
  }

  const prefixLines = (makePrefix: (index: number) => string, fallback: string) => {
    const source = selected || fallback
    const lines = source.split('\n').map((line, i) => `${makePrefix(i)}${line}`).join('\n')
    const needsLead = before.length > 0 && !before.endsWith('\n') ? '\n' : ''
    const value = `${before}${needsLead}${lines}${after}`
    const offset = safeStart + needsLead.length
    return { value, selectionStart: offset, selectionEnd: offset + lines.length }
  }

  switch (action) {
    case 'bold': return wrap('**', '**', 'bold text')
    case 'italic': return wrap('*', '*', 'italic text')
    case 'code': return selected.includes('\n') ? wrap('\n```\n', '\n```\n', 'code') : wrap('`', '`', 'code')
    case 'link': {
      const label = selected || 'link text'
      const prefix = `[${label}](`
      const url = 'https://example.com'
      const value = `${before}${prefix}${url})${after}`
      return {
        value,
        selectionStart: safeStart + prefix.length,
        selectionEnd: safeStart + prefix.length + url.length,
      }
    }
    case 'heading': return prefixLines(() => '## ', 'Heading')
    case 'bulletList': return prefixLines(() => '- ', 'List item')
    case 'orderedList': return prefixLines(i => `${i + 1}. `, 'List item')
    case 'quote': return prefixLines(() => '> ', 'Quote')
  }
}

/** Framework-independent state for MarkdownEditor. */
export class MarkdownEditorState {
  noValidate = false
  composing = false
  private readonly id: string
  private options: MarkdownEditorOptions
  private internalValue: string
  private readonly initialValue: string
  private internalMode: MarkdownEditorMode
  private toolbarFocusIndex = 0
  private touched = false
  private status = ''

  constructor(id: string, options: MarkdownEditorOptions = {}) {
    this.id = id
    this.options = options
    this.initialValue = options.value ?? options.defaultValue ?? ''
    this.internalValue = this.initialValue
    this.internalMode = options.mode ?? options.defaultMode ?? 'split'
  }

  private get labels(): MarkdownEditorLabels {
    return { ...DEFAULT_LABELS, ...this.options.labels }
  }

  get controlledValue(): boolean { return this.options.value !== undefined }
  get controlledMode(): boolean { return this.options.mode !== undefined }
  get locked(): boolean { return Boolean(this.options.disabled || this.options.readOnly) }
  get value(): string { return this.controlledValue ? (this.options.value ?? '') : this.internalValue }
  get mode(): MarkdownEditorMode { return this.controlledMode ? this.options.mode! : this.internalMode }

  sync(options: MarkdownEditorOptions): void {
    this.options = options
  }

  setValue(next: string): void {
    this.internalValue = next
  }

  setMode(next: MarkdownEditorMode): void {
    this.internalMode = next
  }

  get validationMessage(): string {
    if (this.options.errorMessage) return this.options.errorMessage
    if (this.options.required && !this.value.trim()) return this.labels.required
    return ''
  }

  get view(): MarkdownEditorView {
    const labels = this.labels
    const value = this.value
    const mode = this.mode
    const error = this.options.errorMessage || (this.touched && this.options.required && !value.trim() ? labels.required : '')
    const behavior: ValidationBehavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const textareaLabelledby = this.options.ariaLabelledby ?? (this.options.label ? `${this.id}-label` : undefined)
    const textareaLabel = textareaLabelledby ? undefined : (this.options.ariaLabel ?? labels.field)
    const describedBy = mergeAriaIds(
      this.options.ariaDescribedby,
      this.options.description ? `${this.id}-description` : undefined,
      error ? `${this.id}-error` : undefined,
    )

    const tools: MarkdownEditorToolView[] = TOOL_SPECS.map((spec, index) => ({
      action: spec.action,
      label: labels[spec.action],
      shortText: spec.shortText,
      shortcut: spec.shortcut,
      disabled: this.locked || mode === 'preview',
      tabIndex: index === this.toolbarFocusIndex ? 0 : -1,
    }))

    const modes: MarkdownEditorModeView[] = MODES.map(entry => ({
      mode: entry,
      label: labels[entry],
      active: entry === mode,
    }))

    return {
      value,
      mode,
      previewHtml: renderMarkdownToSafeHtml(value),
      showWrite: mode !== 'preview',
      showPreview: mode !== 'write',
      tools,
      modes,
      rows: this.options.rows ?? 8,
      placeholder: this.options.placeholder ?? '',
      labels,
      textareaLabel,
      textareaLabelledby,
      describedBy,
      error,
      behavior,
      locked: this.locked,
      disabled: Boolean(this.options.disabled),
      readOnly: Boolean(this.options.readOnly),
      required: Boolean(this.options.required),
      maxLength: this.options.maxLength,
      status: this.status,
    }
  }

  input(next: string): string | undefined {
    if (this.locked) return undefined
    if (next === this.value) return undefined
    if (!this.controlledValue) this.internalValue = next
    return next
  }

  changeMode(next: MarkdownEditorMode): MarkdownEditorMode | undefined {
    if (next === this.mode) return undefined
    this.status = this.labels.modeChanged(this.labels[next])
    if (!this.controlledMode) this.internalMode = next
    return next
  }

  setToolbarFocusIndex(index: number): void {
    const count = TOOL_SPECS.length
    this.toolbarFocusIndex = ((index % count) + count) % count
  }

  markTouched(): void { this.touched = true }

  reset(): string | undefined {
    this.touched = false
    this.status = ''
    if (this.controlledValue) return undefined
    const changed = this.internalValue !== this.initialValue
    this.internalValue = this.initialValue
    return changed ? this.initialValue : undefined
  }
}

/** Sync live textarea value, preview HTML, and native validity without clobbering active typing. */
export function syncMarkdownEditor(root: HTMLElement, view: MarkdownEditorView, state?: MarkdownEditorState): void {
  const textarea = root.querySelector<HTMLTextAreaElement>('.markdown-editor-textarea')
  if (textarea) {
    if (textarea.value !== view.value && !state?.composing) {
      textarea.value = view.value
    }
    textarea.setCustomValidity(view.behavior === 'native' ? (state?.validationMessage ?? view.error) : '')
  }
  const preview = root.querySelector<HTMLElement>('.markdown-editor-preview-content')
  if (preview) {
    preview.innerHTML = view.previewHtml || `<p class="markdown-editor-empty">${escapeHtmlText(view.labels.emptyPreview)}</p>`
  }
}

/** Connect DOM events, formatting toolbar, view-mode switches, keyboard shortcuts, and form lifecycle. */
export function connectMarkdownEditor(root: HTMLElement, state: MarkdownEditorState, binding: MarkdownEditorBinding): () => void {
  const controller = new AbortController()
  const { signal } = controller

  const getTextarea = () => root.querySelector<HTMLTextAreaElement>('.markdown-editor-textarea')

  const runAction = (action: MarkdownEditorAction) => {
    const textarea = getTextarea()
    if (!textarea || state.locked || state.mode === 'preview') return
    const result = applyMarkdownAction(textarea.value, textarea.selectionStart, textarea.selectionEnd, action)
    const next = state.input(result.value)
    if (next !== undefined) {
      textarea.value = next
      binding.onValueChange?.(next)
    }
    binding.render()
    syncMarkdownEditor(root, state.view, state)
    textarea.focus()
    textarea.setSelectionRange(result.selectionStart, result.selectionEnd)
  }

  root.addEventListener('click', event => {
    const target = event.target as Element | null
    if (!target) return

    const modeButton = target.closest<HTMLButtonElement>('[data-markdown-mode]')
    if (modeButton && !modeButton.disabled && root.contains(modeButton)) {
      event.preventDefault()
      const next = state.changeMode(modeButton.dataset.markdownMode as MarkdownEditorMode)
      if (next !== undefined) binding.onModeChange?.(next)
      binding.render()
      syncMarkdownEditor(root, state.view, state)
      return
    }

    const toolButton = target.closest<HTMLButtonElement>('[data-markdown-action]')
    if (toolButton && !toolButton.disabled && root.contains(toolButton)) {
      event.preventDefault()
      runAction(toolButton.dataset.markdownAction as MarkdownEditorAction)
    }
  }, { signal })

  root.addEventListener('keydown', event => {
    const target = event.target as HTMLElement | null
    if (!target) return

    const toolButton = target.closest<HTMLButtonElement>('[data-markdown-action]')
    if (toolButton) {
      const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-markdown-action]')]
      const index = buttons.indexOf(toolButton)
      if (index < 0) return
      const step = inlineArrowStep(event.key, root)
      let nextIndex: number | undefined
      if (event.key === 'Home') nextIndex = 0
      else if (event.key === 'End') nextIndex = buttons.length - 1
      else if (step !== undefined) nextIndex = (index + step + buttons.length) % buttons.length
      if (nextIndex !== undefined && buttons[nextIndex]) {
        event.preventDefault()
        state.setToolbarFocusIndex(nextIndex)
        binding.render()
        buttons[nextIndex]!.focus()
      }
      return
    }

    if (target.classList.contains('markdown-editor-textarea')) {
      if (state.locked || state.composing || event.isComposing) return
      const mod = event.ctrlKey || event.metaKey
      if (!mod || event.altKey || event.shiftKey) return
      const key = event.key.toLowerCase()
      const code = event.code
      if (code === 'KeyB' || key === 'b') {
        event.preventDefault()
        runAction('bold')
      } else if (code === 'KeyI' || key === 'i') {
        event.preventDefault()
        runAction('italic')
      } else if (code === 'KeyK' || key === 'k') {
        event.preventDefault()
        runAction('link')
      }
    }
  }, { signal })

  root.addEventListener('compositionstart', event => {
    if ((event.target as Element | null)?.classList.contains('markdown-editor-textarea')) {
      state.composing = true
    }
  }, { signal })

  root.addEventListener('compositionend', event => {
    const textarea = event.target as HTMLTextAreaElement | null
    if (!textarea?.classList.contains('markdown-editor-textarea')) return
    state.composing = false
    const next = state.input(textarea.value)
    if (next !== undefined) binding.onValueChange?.(next)
    binding.render()
    syncMarkdownEditor(root, state.view, state)
  }, { signal })

  root.addEventListener('input', event => {
    const textarea = event.target as HTMLTextAreaElement | null
    if (!textarea?.classList.contains('markdown-editor-textarea')) return
    if (state.composing || (event as InputEvent).isComposing) return
    const next = state.input(textarea.value)
    if (next !== undefined) binding.onValueChange?.(next)
    binding.render()
    syncMarkdownEditor(root, state.view, state)
  }, { signal })

  connectFieldLifecycle(root, signal, {
    leave() {
      state.markTouched()
      binding.render()
      syncMarkdownEditor(root, state.view, state)
    },
    invalid() {
      state.markTouched()
      binding.render()
      syncMarkdownEditor(root, state.view, state)
    },
    reset() {
      const next = state.reset()
      if (next !== undefined) binding.onValueChange?.(next)
      binding.render()
      syncMarkdownEditor(root, state.view, state)
    },
    noValidateChange(noValidate) {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      binding.render()
      syncMarkdownEditor(root, state.view, state)
    },
  })

  return () => controller.abort()
}
