import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import { isApple } from './hotkey.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable } from './i18n/labels.js'
import { writeSafeHtml } from './safe-html.js'
import { matchesShortcut, shortcutText } from './shortcut.js'
import { escapeHtmlAttr, escapeHtmlText, isExternalHttpUrl, sanitizeEditorUrl } from './text-editor-html.js'
import { editTextarea, normalizeLineEnds, readTyped, writeTextarea } from './textarea.js'
import type { TypedText } from './textarea.js'
import { moveToolbarFocus } from './toolbar.js'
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
  /** Inserted by a button when no text is selected. */
  sampleText: string
  sampleLinkText: string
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
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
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

const markdownEditorLabels = /* @__PURE__ */ labelTable<MarkdownEditorLabels>(({ t }) => ({
  field: t('markdownEditor.field', 'Markdown editor'),
  toolbar: t('markdownEditor.toolbar', 'Markdown formatting'),
  modeGroup: t('markdownEditor.modeGroup', 'Editor view'),
  write: t('markdownEditor.write', 'Write'),
  preview: t('markdownEditor.preview', 'Preview'),
  split: t('markdownEditor.split', 'Split'),
  previewRegion: t('markdownEditor.previewRegion', 'Markdown preview'),
  emptyPreview: t('markdownEditor.emptyPreview', 'Nothing to preview yet.'),
  bold: t('markdownEditor.bold', 'Bold'),
  italic: t('markdownEditor.italic', 'Italic'),
  heading: t('markdownEditor.heading', 'Heading'),
  link: t('markdownEditor.link', 'Link'),
  bulletList: t('markdownEditor.bulletList', 'Bulleted list'),
  orderedList: t('markdownEditor.orderedList', 'Numbered list'),
  quote: t('markdownEditor.quote', 'Quote'),
  code: t('markdownEditor.code', 'Code'),
  sampleText: t('markdownEditor.sampleText', 'text'),
  sampleLinkText: t('markdownEditor.sampleLinkText', 'link text'),
  required: t('markdownEditor.required', 'Enter Markdown content.'),
  modeChanged: modeLabel => t('markdownEditor.modeChanged', '{mode} view.', { mode: modeLabel }),
}))

const TOOL_SPECS: readonly { action: MarkdownEditorAction; shortText: string; shortcut: string }[] = [
  { action: 'bold', shortText: 'B', shortcut: 'mod+b' },
  { action: 'italic', shortText: 'I', shortcut: 'mod+i' },
  { action: 'heading', shortText: 'H', shortcut: '' },
  { action: 'link', shortText: 'Link', shortcut: 'mod+k' },
  { action: 'bulletList', shortText: '•', shortcut: '' },
  { action: 'orderedList', shortText: '1.', shortcut: '' },
  { action: 'quote', shortText: '“', shortcut: '' },
  { action: 'code', shortText: '</>', shortcut: '' },
]

const MODES: readonly MarkdownEditorMode[] = ['write', 'preview', 'split']

/* ── Safe Markdown-to-HTML renderer (zero external deps, escapes all raw HTML) ── */

const MAX_INLINE_DEPTH = 8
/** Longer labels and addresses are no links. The limit keeps text with many open brackets fast. */
const MAX_LINK_PART = 1000
const INLINE_STYLES = [['**', 'strong'], ['__', 'strong'], ['~~', 'del'], ['*', 'em'], ['_', 'em']] as const
const WORD = /[\p{L}\p{N}]/u

function readLink(text: string, start: number): { label: string; url: string; end: number } | undefined {
  let depth = 0
  const limit = Math.min(text.length, start + MAX_LINK_PART)
  for (let index = start; index < limit; index++) {
    const char = text[index]
    if (char === '\\') index++
    else if (char === '[') depth++
    else if (char === ']' && --depth === 0) {
      if (text[index + 1] !== '(') return
      let parentheses = 0
      const from = index + 2
      for (let end = from; end < Math.min(text.length, from + MAX_LINK_PART); end++) {
        if (text[end] === '(') parentheses++
        else if (text[end] === ')' && parentheses-- === 0) {
          // An optional title follows the address: [label](/page "Title").
          const url = /^\s*<?([^\s<>]+)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*$/.exec(text.slice(from, end))?.[1]
          return url === undefined ? undefined : { label: text.slice(start + 1, index), url, end: end + 1 }
        }
      }
      return
    }
  }
  return undefined
}

function renderInlineMarkdown(text: string, depth = 0, insideLink = false): string {
  let out = ''
  /** Markers with no closing partner further on, so the rest of the text is not searched again for each of them. */
  const unmatched = new Set<string>()
  let index = 0
  while (index < text.length) {
    const char = text[index]!
    if (char === '\\' && /[!-/:-@[-`{-~]/.test(text[index + 1] ?? '')) {
      out += escapeHtmlText(text[index + 1]!)
      index += 2
      continue
    }
    if (char === '`') {
      const fence = /`+/y
      fence.lastIndex = index
      const marker = fence.exec(text)![0]
      const from = index + marker.length
      let end = unmatched.has(marker) ? -1 : text.indexOf(marker, from)
      while (end >= 0 && text[end + marker.length] === '`') {
        while (text[end] === '`') end++
        end = text.indexOf(marker, end)
      }
      if (end < 0) {
        unmatched.add(marker)
        out += marker
        index = from
      } else {
        const code = text.slice(from, end)
        // One space at each end lets code start or end with a backtick.
        const padded = code.startsWith(' ') && code.endsWith(' ') && code.trim()
        out += `<code>${escapeHtmlText(padded ? code.slice(1, -1) : code)}</code>`
        index = end + marker.length
      }
      continue
    }
    if (char === '[' || (char === '!' && text[index + 1] === '[')) {
      const link = depth < MAX_INLINE_DEPTH && !insideLink ? readLink(text, char === '!' ? index + 1 : index) : undefined
      if (link) {
        const label = renderInlineMarkdown(link.label, depth + 1, true)
        const url = sanitizeEditorUrl(link.url)
        const rel = url && isExternalHttpUrl(url) ? ' rel="noopener noreferrer"' : ''
        // A picture is a link to it, so a preview never loads something by itself.
        out += url ? `<a href="${escapeHtmlAttr(url)}"${rel}>${label || escapeHtmlText(url)}</a>` : label
        index = link.end
        continue
      }
    }
    const style = depth < MAX_INLINE_DEPTH && INLINE_STYLES.find(([marker]) => text.startsWith(marker, index))
    if (style) {
      const [marker, tag] = style
      const from = index + marker.length
      // Underscores inside a word, as in file_name, are text. This holds for Ukrainian words too.
      const opens = /\S/.test(text[from] ?? '') && !(char === '_' && WORD.test(text[index - 1] ?? ''))
      let end = opens && !unmatched.has(marker) ? text.indexOf(marker, from + 1) : -1
      while (end >= 0) {
        const doubled = marker.length === 1 && (text[end + 1] === marker || text[end - 1] === marker)
        if (!doubled && /\S/.test(text[end - 1]!) && !(char === '_' && WORD.test(text[end + marker.length] ?? ''))) break
        end = text.indexOf(marker, end + 1)
      }
      if (end >= 0) {
        // For ***both***, the longer marker closes last.
        while (marker.length === 2 && text[end + 2] === char) end++
        out += `<${tag}>${renderInlineMarkdown(text.slice(from, end), depth + 1, insideLink)}</${tag}>`
        index = end + marker.length
        continue
      }
      if (opens) unmatched.add(marker)
      out += marker
      index = from
      continue
    }
    out += escapeHtmlText(char)
    index++
  }
  return out
}

const FENCE = /^ {0,3}(`{3,}(?!.*`)|~{3,})\s*(\S*)/
const RULE = /^ {0,3}(?:-(?:\s*-){2,}|\*(?:\s*\*){2,}|_(?:\s*_){2,})\s*$/
const HEADING = /^ {0,3}(#{1,6})(?:\s+(.*))?$/
const QUOTE = /^ {0,3}>\s?/
const ITEM = /^(\s*)([-*+]|\d{1,9}[.)])(?:\s+(.*))?$/

const startsBlock = (line: string): boolean =>
  FENCE.test(line) || RULE.test(line) || HEADING.test(line) || QUOTE.test(line) || (ITEM.test(line) && /\S/.test(ITEM.exec(line)![3] ?? ''))

function renderItem(body: string): string {
  const task = /^\[([ xX])\]\s+(.+)$/s.exec(body)
  const content = (text: string) => text.split('\n').map(line => renderInlineMarkdown(line)).join('<br>')
  if (!task) return `<li>${content(body)}`
  const done = task[1] !== ' '
  return `<li data-task="${done ? 'done' : 'open'}"><label><input type="checkbox" disabled${done ? ' checked' : ''}> ${content(task[2]!)}</label>`
}

/** Renders the list that starts at `start` and returns the index of the line after it. */
function renderList(lines: readonly string[], start: number): [html: string, next: number] {
  const items: { indent: number; tag: 'ul' | 'ol'; first: number; body: string }[] = []
  let index = start
  for (; index < lines.length; index++) {
    const line = lines[index]!
    const item = RULE.test(line) ? undefined : ITEM.exec(line)
    if (item) {
      const ordered = /\d/.test(item[2]!)
      items.push({
        indent: item[1]!.replaceAll('\t', '    ').length,
        tag: ordered ? 'ol' : 'ul',
        first: ordered ? Number.parseInt(item[2]!, 10) : 1,
        body: item[3] ?? '',
      })
    } else if (!line.trim()) {
      // One empty line may separate items.
      if (!ITEM.test(lines[index + 1] ?? '')) break
    } else if (/^\s/.test(line) || !startsBlock(line)) {
      if (!lines[index - 1]!.trim()) break
      items[items.length - 1]!.body += `\n${line.trim()}`
    } else {
      break
    }
  }
  let html = ''
  const open: { indent: number; tag: 'ul' | 'ol' }[] = []
  for (const item of items) {
    // Two spaces more than the parent start a nested list.
    while (open.length > 1 && item.indent < open[open.length - 1]!.indent) html += `</li></${open.pop()!.tag}>`
    let current: (typeof open)[number] | undefined = open[open.length - 1]
    if (current && item.indent < current.indent + 2) {
      html += '</li>'
      if (current.tag !== item.tag) {
        html += `</${open.pop()!.tag}>`
        current = undefined
      }
    } else {
      current = undefined
    }
    if (!current) {
      html += item.tag === 'ol' && item.first !== 1 ? `<ol start="${item.first}">` : `<${item.tag}>`
      open.push({ indent: item.indent, tag: item.tag })
    }
    html += renderItem(item.body)
  }
  while (open.length) html += `</li></${open.pop()!.tag}>`
  return [html, index]
}

/**
 * Render Markdown to sanitized HTML. Raw HTML in the input is always escaped,
 * and link targets are checked against the safe URL allowlist.
 */
export function renderMarkdownToSafeHtml(markdown: string): string {
  const lines = normalizeLineEnds(markdown).split('\n')
  let html = ''
  let index = 0
  while (index < lines.length) {
    const line = lines[index]!
    if (!line.trim()) {
      index++
      continue
    }
    const fence = FENCE.exec(line)
    if (fence) {
      const code: string[] = []
      const marker = fence[1]!
      index++
      while (index < lines.length && !(lines[index]!.trim().startsWith(marker) && !lines[index]!.trim().replaceAll(marker[0]!, ''))) {
        code.push(lines[index++]!)
      }
      index++
      const language = fence[2] ? ` data-language="${escapeHtmlAttr(fence[2])}"` : ''
      html += `<pre><code${language}>${escapeHtmlText(code.join('\n'))}</code></pre>`
      continue
    }
    if (RULE.test(line)) {
      html += '<hr>'
      index++
      continue
    }
    const heading = HEADING.exec(line)
    if (heading) {
      const level = heading[1]!.length
      html += `<h${level}>${renderInlineMarkdown((heading[2] ?? '').trim())}</h${level}>`
      index++
      continue
    }
    if (QUOTE.test(line)) {
      const quoted: string[] = []
      while (index < lines.length && QUOTE.test(lines[index]!)) quoted.push(lines[index++]!.replace(QUOTE, ''))
      const paragraphs = quoted.join('\n').split(/\n\s*\n/).filter(part => part.trim())
      html += `<blockquote>${paragraphs.map(part => `<p>${part.split('\n').map(text => renderInlineMarkdown(text)).join('<br>')}</p>`).join('')}</blockquote>`
      continue
    }
    if (ITEM.test(line)) {
      const [list, next] = renderList(lines, index)
      html += list
      index = next
      continue
    }
    // Always takes the first line, so every line of the text is used up exactly once.
    const paragraph = [line]
    index++
    while (index < lines.length && lines[index]!.trim() && !startsBlock(lines[index]!)) paragraph.push(lines[index++]!)
    html += `<p>${paragraph.map(text => renderInlineMarkdown(text)).join('<br>')}</p>`
  }
  return html
}

const LINE_PREFIX: Readonly<Partial<Record<MarkdownEditorAction, { matches: RegExp; make: (index: number) => string }>>> = {
  heading: { matches: /^#{1,6}\s+/, make: () => '## ' },
  bulletList: { matches: /^[-*+]\s+/, make: () => '- ' },
  orderedList: { matches: /^\d+[.)]\s+/, make: index => `${index + 1}. ` },
  quote: { matches: /^>\s?/, make: () => '> ' },
}

/** Pure selection transform for Markdown toolbar buttons and shortcuts. A second use takes the format back. */
export function applyMarkdownAction(
  text: string,
  start: number,
  end: number,
  action: MarkdownEditorAction,
  samples: Pick<MarkdownEditorLabels, 'sampleText' | 'sampleLinkText'> = markdownEditorLabels(),
): { value: string; selectionStart: number; selectionEnd: number } {
  let from = Math.max(0, Math.min(start, text.length))
  let to = Math.max(from, Math.min(end, text.length))

  const line = LINE_PREFIX[action]
  if (line) {
    // These formats belong to whole lines, wherever in the line the selection is.
    from = text.lastIndexOf('\n', from - 1) + 1
    if (to > from && text[to - 1] === '\n') to--
    const lineEnd = text.indexOf('\n', to)
    to = lineEnd < 0 ? text.length : lineEnd
    const lines = (text.slice(from, to) || samples.sampleText).split('\n')
    const remove = lines.every(item => line.matches.test(item))
    const listed = action === 'bulletList' || action === 'orderedList'
    const changed = lines.map((item, index) => {
      if (remove) return item.replace(line.matches, '')
      return line.make(index) + item.replace(listed ? /^(?:[-*+]|\d+[.)])\s+/ : line.matches, '')
    }).join('\n')
    return { value: text.slice(0, from) + changed + text.slice(to), selectionStart: from, selectionEnd: from + changed.length }
  }

  // Markdown does not read `**word **` as bold, so spaces at the ends of the selection stay outside.
  while (from < to && /\s/.test(text[from]!)) from++
  while (to > from && /\s/.test(text[to - 1]!)) to--
  const selected = text.slice(from, to)

  if (action === 'link') {
    const prefix = `[${selected || samples.sampleLinkText}](`
    const url = 'https://example.com'
    return {
      value: `${text.slice(0, from)}${prefix}${url})${text.slice(to)}`,
      selectionStart: from + prefix.length,
      selectionEnd: from + prefix.length + url.length,
    }
  }

  const block = action === 'code' && selected.includes('\n')
  const lead = block && from > 0 && text[from - 1] !== '\n' ? '\n' : ''
  const tail = block && to < text.length && text[to] !== '\n' ? '\n' : ''
  const [prefix, suffix] = block
    ? [`${lead}\`\`\`\n`, `\n\`\`\`${tail}`]
    : action === 'bold' ? ['**', '**'] : action === 'italic' ? ['*', '*'] : ['`', '`']
  const size = prefix.length
  const stars = (value: string) => /^\**/.exec(value)![0].length
  const has = (before: string, after: string) => before.endsWith(prefix) && after.startsWith(suffix)
    // One star of a bold marker is not italic.
    && (action !== 'italic' || stars(after) % 2 === 1)
  if (!block && has(text.slice(0, from), text.slice(to))) {
    return { value: text.slice(0, from - size) + selected + text.slice(to + size), selectionStart: from - size, selectionEnd: to - size }
  }
  if (!block && selected.length > size * 2 && has(selected.slice(0, size), selected.slice(-size))
    && (action !== 'italic' || stars(selected) % 2 === 1)) {
    const inner = selected.slice(size, -size)
    return { value: text.slice(0, from) + inner + text.slice(to), selectionStart: from, selectionEnd: from + inner.length }
  }
  const inner = selected || samples.sampleText
  return {
    value: text.slice(0, from) + prefix + inner + suffix + text.slice(to),
    selectionStart: from + size,
    selectionEnd: from + size + inner.length,
  }
}

/** Framework-independent state for MarkdownEditor. */
export class MarkdownEditorState {
  noValidate = false
  composing = false
  /** Set in the browser, where the shortcut names of the platform are known. */
  live = false
  typed: TypedText | undefined
  /** The preview that the page shows now. */
  shownPreview: { element: Element; html: string } | undefined
  private readonly id: string
  private options: MarkdownEditorOptions
  private internalValue: string
  readonly initialValue: string
  private internalMode: MarkdownEditorMode
  private toolbarFocusIndex = 0
  private touched = false
  private status = ''

  constructor(id: string, options: MarkdownEditorOptions = {}) {
    this.id = id
    this.options = options
    this.initialValue = normalizeLineEnds(options.value ?? options.defaultValue ?? '')
    this.internalValue = this.initialValue
    this.internalMode = options.mode ?? options.defaultMode ?? 'split'
  }

  private get labels(): MarkdownEditorLabels {
    return markdownEditorLabels(this.options.labels, this.options.i18n)
  }

  get controlledValue(): boolean { return this.options.value !== undefined }
  get controlledMode(): boolean { return this.options.mode !== undefined }
  get locked(): boolean { return Boolean(this.options.disabled || this.options.readOnly) }
  get value(): string { return this.options.value === undefined ? this.internalValue : normalizeLineEnds(this.options.value) }
  get mode(): MarkdownEditorMode { return this.controlledMode ? this.options.mode! : this.internalMode }

  sync(options: MarkdownEditorOptions): void {
    this.options = options
  }

  setValue(next: string): void {
    this.internalValue = normalizeLineEnds(next)
  }

  setMode(next: MarkdownEditorMode): void {
    this.internalMode = next
  }

  /** The problem that blocks a native submit. An `errorMessage` from the owner is only shown. */
  get validationMessage(): string {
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
      shortText: spec.action === 'link' ? markdownEditorLabels(undefined, this.options.i18n).link : spec.shortText,
      shortcut: shortcutText(spec.shortcut, this.live),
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
      previewHtml: mode === 'write' ? '' : renderMarkdownToSafeHtml(value),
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
    this.toolbarFocusIndex = index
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

/** Sync live textarea value, preview HTML, and native validity without moving the caret. */
export function syncMarkdownEditor(root: HTMLElement, view: MarkdownEditorView, state: MarkdownEditorState): void {
  const textarea = root.querySelector<HTMLTextAreaElement>('.markdown-editor-textarea')
  if (textarea) {
    if (!state.composing) writeTextarea(textarea, view.value, state.typed)
    textarea.setCustomValidity(view.behavior === 'native' ? state.validationMessage : '')
  }
  const preview = root.querySelector<HTMLElement>('.markdown-editor-preview-content')
  if (!preview || !view.showPreview) return
  const html = view.previewHtml || `<p class="markdown-editor-empty">${escapeHtmlText(view.labels.emptyPreview)}</p>`
  // Writing the same content again would drop a selection or the focus of a link in it.
  if (state.shownPreview?.element === preview && state.shownPreview.html === html) return
  writeSafeHtml(preview, html)
  state.shownPreview = { element: preview, html }
}

/** Connect DOM events, formatting toolbar, view-mode switches, keyboard shortcuts, and form lifecycle. */
export function connectMarkdownEditor(root: HTMLElement, state: MarkdownEditorState, binding: MarkdownEditorBinding): () => void {
  const controller = new AbortController()
  const { signal } = controller
  const getTextarea = () => root.querySelector<HTMLTextAreaElement>('.markdown-editor-textarea')
  const isTextarea = (target: EventTarget | null): target is HTMLTextAreaElement =>
    target instanceof HTMLTextAreaElement && target.classList.contains('markdown-editor-textarea')

  state.composing = false
  if (!state.live) {
    state.live = true
    if (isApple()) binding.render()
  }

  const readInput = (textarea: HTMLTextAreaElement) => {
    state.typed = readTyped(textarea)
    const next = state.input(textarea.value)
    if (next !== undefined) binding.onValueChange?.(next)
    binding.render()
  }

  const runAction = (action: MarkdownEditorAction) => {
    const textarea = getTextarea()
    if (!textarea || state.locked || state.mode === 'preview') return
    const result = applyMarkdownAction(textarea.value, textarea.selectionStart, textarea.selectionEnd, action, state.view.labels)
    editTextarea(textarea, result.value, result.selectionStart, result.selectionEnd)
    state.typed = readTyped(textarea)
  }

  const changeMode = (mode: MarkdownEditorMode) => {
    const next = state.changeMode(mode)
    if (next !== undefined) binding.onModeChange?.(next)
    binding.render()
  }

  root.addEventListener('mousedown', event => {
    // Keep the selection visible while the pointer uses the toolbar.
    if ((event.target as Element | null)?.closest('[data-markdown-action]')) event.preventDefault()
  }, { signal })

  root.addEventListener('click', event => {
    const button = (event.target as Element | null)?.closest<HTMLButtonElement>('[data-markdown-mode], [data-markdown-action]')
    if (!button || button.disabled) return
    const { markdownMode, markdownAction } = button.dataset
    if (markdownMode) changeMode(markdownMode as MarkdownEditorMode)
    else runAction(markdownAction as MarkdownEditorAction)
  }, { signal })

  root.addEventListener('keydown', event => {
    const target = event.target as Element | null
    if (event.isComposing || state.composing) return
    if (target?.closest('[data-markdown-action]')) {
      moveToolbarFocus(event, root, [...root.querySelectorAll<HTMLButtonElement>('[data-markdown-action]')], index => {
        state.setToolbarFocusIndex(index)
        binding.render()
      })
      return
    }
    if (!isTextarea(target) || state.locked) return
    const spec = TOOL_SPECS.find(({ shortcut }) => shortcut && matchesShortcut(event, shortcut))
    if (!spec) return
    event.preventDefault()
    runAction(spec.action)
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
      state.markTouched()
      binding.render()
    },
    invalid() {
      state.markTouched()
      if (state.mode === 'preview') {
        // A browser cannot focus a hidden field and would refuse the submit without a word.
        root.querySelector<HTMLElement>('.markdown-editor-write-pane')!.hidden = false
        changeMode('write')
        return
      }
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
