import { mergeAriaIds } from './a11y.js'
import { inlineArrowStep } from './direction.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import {
  isExternalHttpUrl,
  isRichTextEmpty,
  plainTextToRichTextHtml,
  richTextToPlainText,
  sanitizeEditorUrl,
  sanitizeRichTextHtml,
} from './text-editor-html.js'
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
}

export interface TextEditorToolbarItem {
  feature: TextEditorFeature
  label: string
  shortText: string
  shortcut: string
  toggle: boolean
  active: boolean
  disabled: boolean
  tabIndex: 0 | -1
}

export interface TextEditorLinkDialogView {
  open: boolean
  url: string
  text: string
  editingExisting: boolean
  error: string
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

const DEFAULT_LABELS: TextEditorLabels = {
  field: 'Text editor',
  toolbar: 'Formatting options',
  bold: 'Bold',
  italic: 'Italic',
  bulletList: 'Bulleted list',
  orderedList: 'Numbered list',
  link: 'Link',
  undo: 'Undo',
  redo: 'Redo',
  clearFormat: 'Clear formatting',
  linkPanel: 'Insert or edit link',
  linkUrl: 'Link address',
  linkUrlPlaceholder: 'https://example.com',
  linkText: 'Link text',
  linkTextPlaceholder: 'Visible text',
  linkApply: 'Apply link',
  linkRemove: 'Remove link',
  linkCancel: 'Cancel',
  invalidUrl: 'Enter a valid http, https, mailto, tel, or relative address.',
  required: 'Enter some text.',
  tooLong: (current, max) => `Text is too long (${current} of ${max} characters).`,
  characters: (current, max) => max === undefined ? `${current} characters` : `${current} / ${max}`,
  formatApplied: label => `${label} applied.`,
  formatRemoved: label => `${label} removed.`,
  pasted: 'Pasted clean text.',
  undone: 'Undone.',
  redone: 'Redone.',
}

const TOOLBAR_META: Readonly<Record<TextEditorFeature, { shortText: string; shortcut: string; toggle: boolean }>> = {
  bold: { shortText: 'B', shortcut: 'Ctrl+B', toggle: true },
  italic: { shortText: 'I', shortcut: 'Ctrl+I', toggle: true },
  bulletList: { shortText: '•', shortcut: 'Ctrl+Shift+8', toggle: true },
  orderedList: { shortText: '1.', shortcut: 'Ctrl+Shift+7', toggle: true },
  link: { shortText: 'Link', shortcut: 'Ctrl+K', toggle: true },
  undo: { shortText: '↶', shortcut: 'Ctrl+Z', toggle: false },
  redo: { shortText: '↷', shortcut: 'Ctrl+Shift+Z', toggle: false },
  clearFormat: { shortText: 'Tx', shortcut: '', toggle: false },
}

const HISTORY_LIMIT = 100

/** Framework-independent state for the shared small rich-text editor. */
export class TextEditorState {
  noValidate = false
  composing = false
  private readonly id: string
  private options: TextEditorOptions
  private internalValue: string
  private readonly initialValue: string
  private pendingValue: string | undefined
  private undoStack: string[] = []
  private redoStack: string[] = []
  private activeFormats: Readonly<Record<string, boolean>> = {}
  private toolbarFocusIndex = 0
  private linkOpen = false
  private linkUrl = ''
  private linkText = ''
  private linkEditingExisting = false
  private linkError = ''
  private touched = false
  private status = ''

  constructor(id: string, options: TextEditorOptions = {}) {
    this.id = id
    this.options = options
    this.initialValue = sanitizeRichTextHtml(options.value ?? options.defaultValue ?? '')
    this.internalValue = this.initialValue
  }

  private get labels(): TextEditorLabels {
    return { ...DEFAULT_LABELS, ...this.options.labels }
  }

  private get features(): readonly TextEditorFeature[] {
    return this.options.features?.length ? this.options.features : DEFAULT_FEATURES
  }

  get controlled(): boolean {
    return this.options.value !== undefined
  }

  get locked(): boolean {
    return Boolean(this.options.disabled || this.options.readOnly)
  }

  get value(): string {
    if (this.controlled) return sanitizeRichTextHtml(this.options.value ?? '')
    return this.internalValue
  }

  sync(options: TextEditorOptions): void {
    const previousValue = this.value
    this.options = options
    if (this.controlled) {
      const next = sanitizeRichTextHtml(options.value ?? '')
      if (this.pendingValue !== undefined && next !== this.pendingValue) {
        // Controlled owner rejected or transformed the edit.
        this.pendingValue = undefined
      } else if (next !== previousValue) {
        this.pendingValue = undefined
      }
    }
    if (this.locked && this.linkOpen) {
      this.linkOpen = false
      this.linkError = ''
    }
    if (this.toolbarFocusIndex >= this.features.length) {
      this.toolbarFocusIndex = 0
    }
  }

  setValue(nextRaw: string): void {
    const sanitized = sanitizeRichTextHtml(nextRaw)
    this.internalValue = sanitized
    this.pendingValue = undefined
  }

  private computeError(value: string, plainLength: number): string {
    if (this.options.errorMessage) return this.options.errorMessage
    if (!this.touched) return ''
    if (this.options.required && isRichTextEmpty(value)) return this.labels.required
    if (this.options.maxLength !== undefined && plainLength > this.options.maxLength) {
      return this.labels.tooLong(plainLength, this.options.maxLength)
    }
    return ''
  }

  get validationMessage(): string {
    const val = this.value
    const len = richTextToPlainText(val).length
    if (this.options.errorMessage) return this.options.errorMessage
    if (this.options.required && isRichTextEmpty(val)) return this.labels.required
    if (this.options.maxLength !== undefined && len > this.options.maxLength) {
      return this.labels.tooLong(len, this.options.maxLength)
    }
    return ''
  }

  get view(): TextEditorView {
    const labels = this.labels
    const value = this.value
    const plainText = richTextToPlainText(value)
    const empty = plainText.length === 0
    const error = this.computeError(value, plainText.length)
    const behavior: ValidationBehavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const features = this.features
    const toolbar: TextEditorToolbarItem[] = features.map((feature, index) => {
      const meta = TOOLBAR_META[feature]
      const featureDisabled = this.locked
        || (feature === 'undo' && this.undoStack.length === 0)
        || (feature === 'redo' && this.redoStack.length === 0)
      return {
        feature,
        label: labels[feature],
        shortText: meta.shortText,
        shortcut: meta.shortcut,
        toggle: meta.toggle,
        active: Boolean(this.activeFormats[feature]),
        disabled: featureDisabled,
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
      empty,
      characterCount: plainText.length,
      characterSummary: labels.characters(plainText.length, this.options.maxLength),
      toolbar,
      linkDialog: {
        open: this.linkOpen,
        url: this.linkUrl,
        text: this.linkText,
        editingExisting: this.linkEditingExisting,
        error: this.linkError,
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

  /** Commit a user edit, recording undo history and returning the new value if changed. */
  commit(nextRaw: string, options: { recordHistory?: boolean; announce?: string } = {}): string | undefined {
    if (this.locked) return undefined
    const previous = this.value
    const sanitized = sanitizeRichTextHtml(nextRaw)
    if (options.announce !== undefined) this.status = options.announce
    if (sanitized === previous) return undefined

    if (options.recordHistory !== false) {
      this.undoStack.push(previous)
      if (this.undoStack.length > HISTORY_LIMIT) this.undoStack.shift()
      this.redoStack = []
    }

    if (this.controlled) {
      this.pendingValue = sanitized
    } else {
      this.internalValue = sanitized
    }
    return sanitized
  }

  undo(): string | undefined {
    if (this.locked || this.undoStack.length === 0) return undefined
    const previous = this.undoStack.pop()!
    this.redoStack.push(this.value)
    if (this.redoStack.length > HISTORY_LIMIT) this.redoStack.shift()
    this.status = this.labels.undone
    if (this.controlled) this.pendingValue = previous
    else this.internalValue = previous
    return previous
  }

  redo(): string | undefined {
    if (this.locked || this.redoStack.length === 0) return undefined
    const next = this.redoStack.pop()!
    this.undoStack.push(this.value)
    if (this.undoStack.length > HISTORY_LIMIT) this.undoStack.shift()
    this.status = this.labels.redone
    if (this.controlled) this.pendingValue = next
    else this.internalValue = next
    return next
  }

  setActiveFormats(formats: Readonly<Record<string, boolean>>): boolean {
    const keys = ['bold', 'italic', 'bulletList', 'orderedList', 'link']
    let changed = false
    for (const key of keys) {
      if (Boolean(this.activeFormats[key]) !== Boolean(formats[key])) {
        changed = true
        break
      }
    }
    if (changed) this.activeFormats = formats
    return changed
  }

  setToolbarFocusIndex(index: number): void {
    const count = this.features.length
    if (count === 0) return
    this.toolbarFocusIndex = ((index % count) + count) % count
  }

  openLinkDialog(url: string, text: string, editingExisting: boolean): void {
    if (this.locked) return
    this.linkOpen = true
    this.linkUrl = url
    this.linkText = text
    this.linkEditingExisting = editingExisting
    this.linkError = ''
  }

  updateLinkFields(url: string, text: string): void {
    this.linkUrl = url
    this.linkText = text
    if (this.linkError) this.linkError = ''
  }

  validateLinkUrl(): string | undefined {
    const safe = sanitizeEditorUrl(this.linkUrl)
    if (!safe) {
      this.linkError = this.labels.invalidUrl
      return undefined
    }
    this.linkError = ''
    return safe
  }

  closeLinkDialog(): void {
    this.linkOpen = false
    this.linkError = ''
  }

  markTouched(): void {
    this.touched = true
  }

  reset(): string | undefined {
    this.touched = false
    this.linkOpen = false
    this.linkError = ''
    this.undoStack = []
    this.redoStack = []
    this.status = ''
    if (this.controlled) return undefined
    const changed = this.internalValue !== this.initialValue
    this.internalValue = this.initialValue
    return changed ? this.initialValue : undefined
  }
}

/* ── Browser DOM / Selection helpers ────────────── */

function getSurfaceRange(surface: HTMLElement): Range | undefined {
  const selection = document.getSelection()
  if (!selection || selection.rangeCount === 0) return undefined
  const range = selection.getRangeAt(0)
  if (!surface.contains(range.commonAncestorContainer)) return undefined
  return range
}

function selectAllInSurface(surface: HTMLElement): Range {
  const range = document.createRange()
  range.selectNodeContents(surface)
  const selection = document.getSelection()
  if (selection) {
    selection.removeAllRanges()
    selection.addRange(range)
  }
  return range
}

function closestTag(node: Node | null, surface: HTMLElement, tagName: string): HTMLElement | undefined {
  let current: Node | null = node
  while (current && current !== surface) {
    if (current.nodeType === Node.ELEMENT_NODE && (current as HTMLElement).tagName.toLowerCase() === tagName) {
      return current as HTMLElement
    }
    current = current.parentNode
  }
  return undefined
}

function unwrapElement(el: HTMLElement): void {
  const parent = el.parentNode
  if (!parent) return
  while (el.firstChild) parent.insertBefore(el.firstChild, el)
  parent.removeChild(el)
}

function readActiveFormats(surface: HTMLElement): Record<string, boolean> {
  const range = getSurfaceRange(surface)
  const node = range?.startContainer ?? null
  return {
    bold: Boolean(closestTag(node, surface, 'strong') || closestTag(node, surface, 'b')),
    italic: Boolean(closestTag(node, surface, 'em') || closestTag(node, surface, 'i')),
    bulletList: Boolean(closestTag(node, surface, 'ul')),
    orderedList: Boolean(closestTag(node, surface, 'ol')),
    link: Boolean(closestTag(node, surface, 'a')),
  }
}

function toggleInlineFormatting(surface: HTMLElement, tag: 'strong' | 'em'): boolean {
  const range = getSurfaceRange(surface) ?? selectAllInSurface(surface)
  const existing = closestTag(range.commonAncestorContainer, surface, tag)
    ?? closestTag(range.startContainer, surface, tag)
  if (existing) {
    unwrapElement(existing)
    return false
  }
  if (range.collapsed) {
    // When caret is collapsed on a non-empty block, wrap the current block text so keyboard/button activation has deterministic effect.
    const block = closestTag(range.startContainer, surface, 'p')
      ?? closestTag(range.startContainer, surface, 'li')
      ?? surface
    const text = block.textContent ?? ''
    if (!text.trim()) return false
    const wrapper = document.createElement(tag)
    while (block.firstChild) wrapper.appendChild(block.firstChild)
    block.appendChild(wrapper)
    return true
  }
  const fragment = range.extractContents()
  const blocks = [...fragment.children].filter(el => {
    const name = el.tagName.toLowerCase()
    return name === 'p' || name === 'li' || name === 'blockquote'
  })
  if (blocks.length > 0 && blocks.length === fragment.children.length) {
    for (const block of blocks) {
      const wrapper = document.createElement(tag)
      while (block.firstChild) wrapper.appendChild(block.firstChild)
      block.appendChild(wrapper)
    }
    range.insertNode(fragment)
    const selection = document.getSelection()
    if (selection && blocks[0]) {
      const nextRange = document.createRange()
      nextRange.selectNodeContents(blocks[0])
      selection.removeAllRanges()
      selection.addRange(nextRange)
    }
    return true
  }
  const wrapper = document.createElement(tag)
  wrapper.appendChild(fragment)
  range.insertNode(wrapper)
  const selection = document.getSelection()
  if (selection) {
    const nextRange = document.createRange()
    nextRange.selectNodeContents(wrapper)
    selection.removeAllRanges()
    selection.addRange(nextRange)
  }
  return true
}

function toggleListFormatting(surface: HTMLElement, listTag: 'ul' | 'ol'): boolean {
  const range = getSurfaceRange(surface)
  const existingList = range ? (closestTag(range.startContainer, surface, 'ul') ?? closestTag(range.startContainer, surface, 'ol')) : undefined

  if (existingList) {
    if (existingList.tagName.toLowerCase() === listTag) {
      // Convert list items back into <p> elements.
      const parent = existingList.parentNode!
      for (const li of [...existingList.querySelectorAll(':scope > li')]) {
        const p = document.createElement('p')
        while (li.firstChild) p.appendChild(li.firstChild)
        parent.insertBefore(p, existingList)
      }
      parent.removeChild(existingList)
      return false
    }
    // Switch between <ul> and <ol>.
    const replacement = document.createElement(listTag)
    while (existingList.firstChild) replacement.appendChild(existingList.firstChild)
    existingList.parentNode!.replaceChild(replacement, existingList)
    return true
  }

  const block = range ? closestTag(range.startContainer, surface, 'p') : undefined
  const list = document.createElement(listTag)
  const li = document.createElement('li')
  if (block && block.parentNode === surface) {
    while (block.firstChild) li.appendChild(block.firstChild)
    list.appendChild(li)
    surface.replaceChild(list, block)
  } else {
    const selectedText = range && !range.collapsed ? range.extractContents() : null
    if (selectedText && selectedText.textContent?.trim()) {
      li.appendChild(selectedText)
      list.appendChild(li)
      range!.insertNode(list)
    } else if (surface.childNodes.length > 0 && surface.textContent?.trim()) {
      const blocks = [...surface.children].filter(el => el.tagName.toLowerCase() === 'p')
      if (blocks.length > 0) {
        for (const p of blocks) {
          const item = document.createElement('li')
          while (p.firstChild) item.appendChild(p.firstChild)
          list.appendChild(item)
        }
        surface.replaceChildren(list)
      } else {
        while (surface.firstChild) li.appendChild(surface.firstChild)
        list.appendChild(li)
        surface.appendChild(list)
      }
    } else {
      li.appendChild(document.createElement('br'))
      list.appendChild(li)
      surface.replaceChildren(list)
    }
  }
  return true
}

function insertSanitizedFragment(surface: HTMLElement, safeHtml: string, savedRange?: Range): void {
  const template = document.createElement('template')
  template.innerHTML = safeHtml
  const fragment = template.content
  const range = savedRange && surface.contains(savedRange.commonAncestorContainer)
    ? savedRange
    : getSurfaceRange(surface)

  if (!range) {
    surface.appendChild(fragment)
    return
  }

  range.deleteContents()
  const lastInserted = fragment.lastChild
  range.insertNode(fragment)
  if (lastInserted) {
    const selection = document.getSelection()
    if (selection) {
      const after = document.createRange()
      after.setStartAfter(lastInserted)
      after.collapse(true)
      selection.removeAllRanges()
      selection.addRange(after)
    }
  }
}

/** Synchronize imperative DOM properties (surface HTML, hidden value, native validity) without clobbering active typing or IME composition. */
export function syncTextEditor(root: HTMLElement, view: TextEditorView, state?: TextEditorState): void {
  const surface = root.querySelector<HTMLElement>('.text-editor-surface')
  const hidden = root.querySelector<HTMLInputElement>('.text-editor-value')
  const validity = root.querySelector<HTMLInputElement>('.text-editor-validity')

  if (hidden && hidden.value !== view.value) hidden.value = view.value
  if (validity) {
    validity.value = view.empty ? '' : 'ok'
    validity.setCustomValidity(view.behavior === 'native' ? (state?.validationMessage ?? view.error) : '')
  }

  if (surface && !state?.composing) {
    const currentSanitized = sanitizeRichTextHtml(surface.innerHTML)
    const isFocused = document.activeElement === surface
    // Only replace surface DOM when value diverged externally (controlled update, undo/redo, reset, initial mount).
    if (currentSanitized !== view.value && (!isFocused || view.value === '' || surface.dataset.syncedValue !== view.value)) {
      surface.innerHTML = view.value
    }
    surface.dataset.syncedValue = view.value
    surface.dataset.empty = view.empty ? 'true' : 'false'
  }

  const linkUrlInput = root.querySelector<HTMLInputElement>('.text-editor-link-url')
  const linkTextInput = root.querySelector<HTMLInputElement>('.text-editor-link-text')
  if (linkUrlInput && document.activeElement !== linkUrlInput && linkUrlInput.value !== view.linkDialog.url) {
    linkUrlInput.value = view.linkDialog.url
  }
  if (linkTextInput && document.activeElement !== linkTextInput && linkTextInput.value !== view.linkDialog.text) {
    linkTextInput.value = view.linkDialog.text
  }
}

/** Connect DOM events, formatting commands, safe paste, Ukrainian/IME composition, keyboard shortcuts, and form lifecycle. */
export function connectTextEditor(root: HTMLElement, state: TextEditorState, binding: TextEditorBinding): () => void {
  const controller = new AbortController()
  const { signal } = controller
  let savedRange: Range | undefined

  const getSurface = () => root.querySelector<HTMLElement>('.text-editor-surface')

  const notify = (nextValue: string | undefined) => {
    const view = state.view
    syncTextEditor(root, view, state)
    if (nextValue !== undefined) binding.onValueChange?.(nextValue)
    binding.render()
    syncTextEditor(root, state.view, state)
  }

  const syncFormats = () => {
    const surface = getSurface()
    if (!surface) return
    if (state.setActiveFormats(readActiveFormats(surface))) {
      binding.render()
    }
  }

  const applyFeature = (feature: TextEditorFeature) => {
    const surface = getSurface()
    if (!surface || state.locked) return

    if (feature === 'undo') {
      const next = state.undo()
      if (next !== undefined) {
        surface.innerHTML = next
        surface.dataset.syncedValue = next
        notify(next)
      }
      return
    }
    if (feature === 'redo') {
      const next = state.redo()
      if (next !== undefined) {
        surface.innerHTML = next
        surface.dataset.syncedValue = next
        notify(next)
      }
      return
    }
    if (feature === 'link') {
      const range = getSurfaceRange(surface)
      savedRange = range?.cloneRange()
      const existing = range ? closestTag(range.startContainer, surface, 'a') : undefined
      const url = existing?.getAttribute('href') ?? ''
      const text = existing?.textContent ?? (range && !range.collapsed ? range.toString() : '')
      state.openLinkDialog(url, text, Boolean(existing))
      binding.render()
      syncTextEditor(root, state.view, state)
      queueMicrotask(() => {
        if (!signal.aborted) root.querySelector<HTMLInputElement>('.text-editor-link-url')?.focus()
      })
      return
    }
    if (feature === 'clearFormat') {
      const plain = richTextToPlainText(surface.innerHTML)
      const nextHtml = plainTextToRichTextHtml(plain)
      surface.innerHTML = nextHtml
      const next = state.commit(nextHtml, { announce: state.view.labels.formatRemoved(state.view.labels.clearFormat) })
      notify(next)
      return
    }

    surface.focus()
    let applied = false
    if (feature === 'bold') applied = toggleInlineFormatting(surface, 'strong')
    else if (feature === 'italic') applied = toggleInlineFormatting(surface, 'em')
    else if (feature === 'bulletList') applied = toggleListFormatting(surface, 'ul')
    else if (feature === 'orderedList') applied = toggleListFormatting(surface, 'ol')

    const labels = state.view.labels
    const announce = applied ? labels.formatApplied(labels[feature]) : labels.formatRemoved(labels[feature])
    const sanitized = sanitizeRichTextHtml(surface.innerHTML)
    surface.innerHTML = sanitized
    const next = state.commit(sanitized, { announce })
    state.setActiveFormats(readActiveFormats(surface))
    notify(next)
  }

  const applyLink = () => {
    const surface = getSurface()
    if (!surface || state.locked) return
    const safeUrl = state.validateLinkUrl()
    if (!safeUrl) {
      binding.render()
      syncTextEditor(root, state.view, state)
      root.querySelector<HTMLInputElement>('.text-editor-link-url')?.focus()
      return
    }

    const linkText = state.view.linkDialog.text.trim() || safeUrl
    const existing = savedRange ? closestTag(savedRange.startContainer, surface, 'a') : undefined
    if (existing) {
      existing.setAttribute('href', safeUrl)
      if (isExternalHttpUrl(safeUrl)) existing.setAttribute('rel', 'noopener noreferrer')
      else existing.removeAttribute('rel')
      existing.textContent = linkText
    } else {
      const anchorHtml = `<a href="${safeUrl.replace(/"/g, '&quot;')}">${linkText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</a>`
      insertSanitizedFragment(surface, sanitizeRichTextHtml(anchorHtml), savedRange)
    }

    state.closeLinkDialog()
    const sanitized = sanitizeRichTextHtml(surface.innerHTML)
    surface.innerHTML = sanitized
    const next = state.commit(sanitized, { announce: state.view.labels.formatApplied(state.view.labels.link) })
    savedRange = undefined
    notify(next)
    surface.focus()
  }

  const removeLink = () => {
    const surface = getSurface()
    if (!surface || state.locked) return
    const existing = savedRange ? closestTag(savedRange.startContainer, surface, 'a') : undefined
    if (existing) unwrapElement(existing)
    state.closeLinkDialog()
    const sanitized = sanitizeRichTextHtml(surface.innerHTML)
    surface.innerHTML = sanitized
    const next = state.commit(sanitized, { announce: state.view.labels.formatRemoved(state.view.labels.link) })
    savedRange = undefined
    notify(next)
    surface.focus()
  }

  // Click delegation for label, toolbar buttons, and link dialog buttons.
  root.addEventListener('click', event => {
    const target = event.target as Element | null
    if (!target) return

    if (target.closest('.text-editor-label')) {
      event.preventDefault()
      getSurface()?.focus()
      return
    }

    const toolButton = target.closest<HTMLButtonElement>('[data-editor-feature]')
    if (toolButton && !toolButton.disabled && root.contains(toolButton)) {
      event.preventDefault()
      applyFeature(toolButton.dataset.editorFeature as TextEditorFeature)
      return
    }

    const linkAction = target.closest<HTMLButtonElement>('[data-editor-link-action]')
    if (linkAction && root.contains(linkAction)) {
      event.preventDefault()
      const action = linkAction.dataset.editorLinkAction
      if (action === 'apply') applyLink()
      else if (action === 'remove') removeLink()
      else if (action === 'cancel') {
        state.closeLinkDialog()
        savedRange = undefined
        binding.render()
        getSurface()?.focus()
      }
    }
  }, { signal })

  // Keyboard navigation in toolbar, link dialog, and editing shortcuts.
  root.addEventListener('keydown', event => {
    const target = event.target as HTMLElement | null
    if (!target) return

    // Roving tabindex in toolbar (RTL aware).
    const toolButton = target.closest<HTMLButtonElement>('[data-editor-feature]')
    if (toolButton) {
      const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-editor-feature]')]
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

    // Link bar keyboard handling (Enter applies, Escape closes and restores focus).
    if (target.closest('.text-editor-link-bar')) {
      if (event.key === 'Escape') {
        event.preventDefault()
        state.closeLinkDialog()
        savedRange = undefined
        binding.render()
        getSurface()?.focus()
      } else if (event.key === 'Enter' && target instanceof HTMLInputElement) {
        event.preventDefault()
        applyLink()
      }
      return
    }

    // Surface shortcuts — never intercept while composing IME input (Ukrainian/CJK/dead keys).
    const surface = target.closest<HTMLElement>('.text-editor-surface')
    if (!surface || state.locked || state.composing || event.isComposing) return
    const mod = event.ctrlKey || event.metaKey
    if (!mod || event.altKey) return

    const key = event.key.toLowerCase()
    const code = event.code
    // Use physical key `code` alongside `key` so Ukrainian keyboard layouts trigger the same shortcuts.
    if ((code === 'KeyB' || key === 'b') && !event.shiftKey) {
      event.preventDefault()
      applyFeature('bold')
    } else if ((code === 'KeyI' || key === 'i') && !event.shiftKey) {
      event.preventDefault()
      applyFeature('italic')
    } else if ((code === 'KeyK' || key === 'k') && !event.shiftKey) {
      event.preventDefault()
      applyFeature('link')
    } else if ((code === 'Digit8' || key === '*' || key === '8') && event.shiftKey) {
      event.preventDefault()
      applyFeature('bulletList')
    } else if ((code === 'Digit7' || key === '&' || key === '7') && event.shiftKey) {
      event.preventDefault()
      applyFeature('orderedList')
    } else if ((code === 'KeyZ' || key === 'z') && !event.shiftKey) {
      event.preventDefault()
      applyFeature('undo')
    } else if (((code === 'KeyZ' || key === 'z') && event.shiftKey) || ((code === 'KeyY' || key === 'y') && !event.shiftKey)) {
      event.preventDefault()
      applyFeature('redo')
    }
  }, { signal })

  // Composition events (IME, dead keys, Ukrainian mobile keyboards).
  root.addEventListener('compositionstart', event => {
    if ((event.target as Element | null)?.closest('.text-editor-surface')) {
      state.composing = true
    }
  }, { signal })

  root.addEventListener('compositionend', event => {
    const surface = (event.target as Element | null)?.closest<HTMLElement>('.text-editor-surface')
    if (!surface) return
    state.composing = false
    const next = state.commit(surface.innerHTML)
    notify(next)
  }, { signal })

  // Input events on surface & link dialog inputs.
  root.addEventListener('input', event => {
    const target = event.target as HTMLElement | null
    if (!target) return
    if (target.classList.contains('text-editor-link-url') || target.classList.contains('text-editor-link-text')) {
      const urlInput = root.querySelector<HTMLInputElement>('.text-editor-link-url')
      const textInput = root.querySelector<HTMLInputElement>('.text-editor-link-text')
      state.updateLinkFields(urlInput?.value ?? '', textInput?.value ?? '')
      return
    }
    const surface = target.closest<HTMLElement>('.text-editor-surface')
    if (!surface || state.composing || (event as InputEvent).isComposing) return
    const next = state.commit(surface.innerHTML)
    notify(next)
  }, { signal })

  // Safe paste: sanitize HTML or convert plain text before inserting into the surface.
  root.addEventListener('paste', event => {
    const surface = (event.target as Element | null)?.closest<HTMLElement>('.text-editor-surface')
    if (!surface || state.locked) return
    event.preventDefault()
    const clipboard = (event as ClipboardEvent).clipboardData
    const rawHtml = clipboard?.getData('text/html') ?? ''
    const rawText = clipboard?.getData('text/plain') ?? ''
    const safeHtml = rawHtml ? sanitizeRichTextHtml(rawHtml) : plainTextToRichTextHtml(rawText)
    if (!safeHtml) return
    insertSanitizedFragment(surface, safeHtml)
    const sanitized = sanitizeRichTextHtml(surface.innerHTML)
    surface.innerHTML = sanitized
    const next = state.commit(sanitized, { announce: state.view.labels.pasted })
    notify(next)
  }, { signal })

  // Track active formatting on pointer/selection movement.
  root.addEventListener('keyup', event => {
    if ((event.target as Element | null)?.closest('.text-editor-surface') && !state.composing) {
      syncFormats()
    }
  }, { signal })
  root.addEventListener('mouseup', event => {
    if ((event.target as Element | null)?.closest('.text-editor-surface')) {
      syncFormats()
    }
  }, { signal })

  connectFieldLifecycle(root, signal, {
    leave() {
      state.markTouched()
      binding.render()
      syncTextEditor(root, state.view, state)
    },
    invalid() {
      state.markTouched()
      binding.render()
      syncTextEditor(root, state.view, state)
      getSurface()?.focus()
    },
    reset() {
      const next = state.reset()
      const surface = getSurface()
      if (surface) {
        surface.innerHTML = state.view.value
        surface.dataset.syncedValue = state.view.value
      }
      notify(next)
    },
    noValidateChange(noValidate) {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      binding.render()
      syncTextEditor(root, state.view, state)
    },
  })

  return () => controller.abort()
}
