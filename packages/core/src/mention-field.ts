import { mergeAriaIds } from './a11y.js'
import { inlineArrowStep } from './direction.js'
import { observeInteractOutside } from './interact-outside.js'
import { foldSearchText } from './search-text.js'
import type { ValidationBehavior } from './types.js'

/** One person or entity that can be inserted when typing a trigger such as `@`. */
export interface MentionItem {
  value: string
  label: string
  /** Short handle inserted after the trigger (e.g. `olena`). Defaults to `value`. */
  handle?: string
  /** Optional subtitle shown in the suggestion row (e.g. role or email). */
  description?: string
  /** Extra search terms matched alongside `label`, `handle`, `value`, and `description`. */
  keywords?: readonly string[]
  disabled?: boolean
}

/** Structured record of one mention currently present in the field text. */
export interface MentionMatch {
  value: string
  label: string
  handle: string
  trigger: string
  start: number
  end: number
}

/** Trigger token currently under the user's caret. */
export interface ActiveMention {
  trigger: string
  query: string
  start: number
  end: number
}

export interface MentionEntry extends MentionItem {
  id: string
  handleText: string
  active: boolean
}

export interface MentionFieldLabels {
  field: string
  suggestions: string
  empty: string
  results: (count: number) => string
  inserted: (label: string) => string
  required: string
}

export interface MentionFieldOptions {
  value?: string
  defaultValue?: string
  items?: readonly MentionItem[]
  /** Single trigger character. Defaults to `'@'`. */
  trigger?: string
  /** Multiple trigger characters (overrides `trigger`, e.g. `['@', '#']`). */
  triggers?: readonly string[]
  /** Maximum suggestions shown at once. Defaults to `8`. */
  maxSuggestions?: number
  /** Allow spaces inside the mention query while typing. Defaults to `false`. */
  allowSpaces?: boolean
  rows?: number
  locale?: string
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
  labels?: Partial<MentionFieldLabels>
}

export interface MentionFieldView {
  value: string
  mentions: MentionMatch[]
  mentionsJson: string
  open: boolean
  activeTrigger: string | undefined
  entries: MentionEntry[]
  activeId: string | undefined
  rows: number
  labels: MentionFieldLabels
  inputLabel: string | undefined
  inputLabelledby: string | undefined
  describedBy: string | undefined
  error: string
  customValidity: string
  behavior: ValidationBehavior
  locked: boolean
  status: string
}

const defaultLabels: MentionFieldLabels = {
  field: 'Message',
  suggestions: 'Mention suggestions',
  empty: 'No matching people.',
  results: count => `${count} ${count === 1 ? 'suggestion' : 'suggestions'} available.`,
  inserted: label => `Mentioned ${label}.`,
  required: 'Enter a message.',
}

const triggerBoundary = /[\s([{'"«„—–/-]/

/** Finds an active mention trigger token ending at `caret`, if the boundary rules match. */
export function findActiveMention(
  text: string,
  caret: number,
  triggers: readonly string[] = ['@'],
  allowSpaces = false,
): ActiveMention | undefined {
  if (caret < 1 || caret > text.length || !triggers.length) return undefined
  const triggerSet = new Set(triggers.filter(token => token.length === 1))
  if (!triggerSet.size) return undefined

  for (let index = caret - 1; index >= 0; index -= 1) {
    const ch = text[index]!
    if (ch === '\n' || ch === '\r') return undefined
    if (!allowSpaces && /\s/.test(ch)) return undefined
    if (triggerSet.has(ch)) {
      const before = index > 0 ? text[index - 1]! : ''
      if (index === 0 || triggerBoundary.test(before)) {
        const query = text.slice(index + 1, caret)
        if (allowSpaces && /\s{2,}/.test(query)) return undefined
        return { trigger: ch, query, start: index, end: caret }
      }
      return undefined
    }
  }
  return undefined
}

/** Resolves the token written after the trigger character for an item. */
export function mentionToken(item: MentionItem): string {
  return (item.handle ?? item.value).trim()
}

/** Replaces an active mention token with the chosen item and returns the new text and caret. */
export function insertMention(
  text: string,
  active: ActiveMention,
  item: MentionItem,
): { text: string; caret: number; match: MentionMatch } {
  const handle = mentionToken(item)
  const inserted = `${active.trigger}${handle}`
  const after = text.slice(active.end)
  const needsSpace = after.length === 0 || !/^[\s.,!?;:)\]}]/.test(after)
  const suffix = needsSpace ? ' ' : ''
  const nextText = `${text.slice(0, active.start)}${inserted}${suffix}${after}`
  const end = active.start + inserted.length
  return {
    text: nextText,
    caret: end + suffix.length,
    match: {
      value: item.value,
      label: item.label,
      handle,
      trigger: active.trigger,
      start: active.start,
      end,
    },
  }
}

/** Scans `text` and returns all structured mentions matching the given `items`. */
export function extractMentions(
  text: string,
  items: readonly MentionItem[],
  triggers: readonly string[] = ['@'],
): MentionMatch[] {
  if (!text || !items.length || !triggers.length) return []
  const byToken = new Map<string, MentionItem>()
  for (const item of items) {
    const handle = mentionToken(item)
    if (handle) byToken.set(handle.toLowerCase(), item)
  }
  const triggerSet = new Set(triggers.filter(token => token.length === 1))
  if (!triggerSet.size || !byToken.size) return []

  const tokens = [...byToken.keys()].sort((a, b) => b.length - a.length)
  const matches: MentionMatch[] = []
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!
    if (!triggerSet.has(ch)) continue
    if (i > 0 && !triggerBoundary.test(text[i - 1]!)) continue
    const rest = text.slice(i + 1).toLowerCase()
    for (const token of tokens) {
      if (!rest.startsWith(token)) continue
      const end = i + 1 + token.length
      const nextChar = text[end]
      if (nextChar && !/[\s.,!?;:)\]}]/.test(nextChar)) continue
      const item = byToken.get(token)!
      matches.push({
        value: item.value,
        label: item.label,
        handle: mentionToken(item),
        trigger: ch,
        start: i,
        end,
      })
      i = end - 1
      break
    }
  }
  return matches
}

/** Filters and ranks mention items using Ukrainian-aware text folding. */
export function filterMentionItems(
  items: readonly MentionItem[],
  query: string,
  locale = 'en',
  limit = 8,
): MentionItem[] {
  const folded = foldSearchText(query.trim(), locale)
  if (!folded) return items.slice(0, limit)
  const words = folded.split(/\s+/)
  const buckets: MentionItem[][] = [[], [], [], []]
  for (const item of items) {
    const handle = foldSearchText(mentionToken(item), locale)
    const label = foldSearchText(item.label, locale)
    const desc = item.description ? foldSearchText(item.description, locale) : ''
    const keywords = item.keywords?.map(kw => foldSearchText(kw, locale)) ?? []
    let score = -1
    if (handle === folded || label === folded) score = 0
    else if (handle.startsWith(folded) || label.startsWith(folded)) score = 1
    else if (keywords.some(kw => kw.startsWith(folded))) score = 2
    else {
      const combined = `${label} ${handle} ${desc} ${keywords.join(' ')}`
      if (words.every(word => combined.includes(word))) score = 3
    }
    if (score >= 0) buckets[score]!.push(item)
  }
  return buckets.flat().slice(0, limit)
}

/** Shared state machine for MentionField across all seven adapters. */
export class MentionFieldState {
  noValidate = false
  revealActive = false
  private readonly id: string
  private options: MentionFieldOptions
  private internalValue: string
  private activeMention: ActiveMention | undefined
  private dismissedKey: string | undefined
  private activeValue: string | undefined
  private touched = false
  private status = ''

  constructor(id: string, options: MentionFieldOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? ''
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get locale(): string { return this.options.locale ?? 'en' }
  private get triggers(): readonly string[] {
    return this.options.triggers?.length ? this.options.triggers : [this.options.trigger ?? '@']
  }
  private get items(): readonly MentionItem[] { return this.options.items ?? [] }
  private get labels(): MentionFieldLabels { return { ...defaultLabels, ...this.options.labels } }

  get value(): string { return this.options.value !== undefined ? this.options.value : this.internalValue }
  get open(): boolean { return !this.locked && this.activeMention !== undefined }

  sync(options: MentionFieldOptions): void {
    this.options = options
    if (this.locked) this.close()
  }

  /** Updates the text and active mention state from a textarea input or caret move. */
  input(text: string, caret: number): boolean {
    if (this.locked) return false
    const previous = this.value
    if (this.options.value === undefined) this.internalValue = text
    this.updateCaret(text, caret)
    return previous !== text
  }

  /** Re-evaluates the mention trigger at `caret` without changing text. */
  updateCaret(text: string, caret: number): void {
    if (this.locked) {
      this.close()
      return
    }
    const found = findActiveMention(text, caret, this.triggers, !!this.options.allowSpaces)
    if (!found) {
      this.activeMention = undefined
      this.dismissedKey = undefined
      this.activeValue = undefined
      return
    }
    const key = `${found.start}:${found.trigger}`
    if (this.dismissedKey === key) {
      this.activeMention = undefined
      return
    }
    this.dismissedKey = undefined
    this.activeMention = found
    const matches = this.filtered()
    const current = this.activeValue ? matches.find(item => item.value === this.activeValue && !item.disabled) : undefined
    this.activeValue = current?.value ?? matches.find(item => !item.disabled)?.value
    this.revealActive = true
    this.status = matches.length ? this.labels.results(matches.length) : this.labels.empty
  }

  dismiss(): void {
    if (this.activeMention) this.dismissedKey = `${this.activeMention.start}:${this.activeMention.trigger}`
    this.activeMention = undefined
    this.activeValue = undefined
  }

  close(): void {
    this.activeMention = undefined
    this.activeValue = undefined
    this.dismissedKey = undefined
  }

  highlight(value: string): void {
    const match = this.filtered().find(item => item.value === value && !item.disabled)
    if (match) this.activeValue = match.value
  }

  move(step: number): void {
    const matches = this.filtered().filter(item => !item.disabled)
    if (!matches.length) {
      this.activeValue = undefined
      return
    }
    const index = matches.findIndex(item => item.value === this.activeValue)
    let next: number
    if (step === Number.NEGATIVE_INFINITY) next = 0
    else if (step === Number.POSITIVE_INFINITY) next = matches.length - 1
    else if (index < 0) next = step > 0 ? 0 : matches.length - 1
    else next = Math.max(0, Math.min(matches.length - 1, index + step))
    this.activeValue = matches[next]!.value
    this.revealActive = true
  }

  /** Selects the active (or specified) mention suggestion. */
  select(value?: string): { text: string; caret: number; item: MentionItem; mentions: MentionMatch[] } | undefined {
    if (this.locked || !this.activeMention) return undefined
    const target = value ?? this.activeValue
    if (!target) return undefined
    const item = this.filtered().find(entry => entry.value === target && !entry.disabled)
    if (!item) return undefined
    const result = insertMention(this.value, this.activeMention, item)
    if (this.options.value === undefined) this.internalValue = result.text
    this.close()
    this.touched = true
    this.status = this.labels.inserted(item.label)
    const mentions = extractMentions(result.text, this.items, this.triggers)
    return { text: result.text, caret: result.caret, item, mentions }
  }

  reset(): void {
    this.internalValue = this.options.defaultValue ?? ''
    this.touched = false
    this.status = ''
    this.close()
  }

  showValidation(): void {
    this.touched = true
  }

  private filtered(): MentionItem[] {
    if (!this.activeMention) return []
    return filterMentionItems(this.items, this.activeMention.query, this.locale, this.options.maxSuggestions ?? 8)
  }

  get view(): MentionFieldView {
    const labels = this.labels
    const value = this.value
    const mentions = extractMentions(value, this.items, this.triggers)
    const filtered = this.filtered()
    const active = this.activeValue && filtered.some(item => item.value === this.activeValue && !item.disabled)
      ? this.activeValue
      : filtered.find(item => !item.disabled)?.value

    const trigger = this.activeMention?.trigger ?? this.triggers[0] ?? '@'
    const entries: MentionEntry[] = filtered.map((item, index) => ({
      ...item,
      id: `${this.id}-opt-${index}`,
      handleText: `${trigger}${mentionToken(item)}`,
      active: item.value === active,
    }))
    const activeEntry = entries.find(entry => entry.active)

    const behavior: ValidationBehavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const validationError = this.options.required && !value.trim() ? labels.required : ''
    const externalError = this.options.errorMessage ?? ''
    const error = externalError || (this.touched ? validationError : '')
    const customValidity = behavior === 'native' ? (externalError || validationError) : ''

    const labelId = this.options.label ? `${this.id}-label` : undefined
    const inputLabelledby = mergeAriaIds(this.options.ariaLabelledby, labelId)
    const inputLabel = inputLabelledby ? undefined : (this.options.ariaLabel ?? labels.field)
    const describedBy = mergeAriaIds(
      this.options.ariaDescribedby,
      this.options.description ? `${this.id}-description` : undefined,
      error ? `${this.id}-error` : undefined,
    )

    return {
      value,
      mentions,
      mentionsJson: JSON.stringify(mentions),
      open: this.open,
      activeTrigger: this.activeMention?.trigger,
      entries,
      activeId: activeEntry?.id,
      rows: this.options.rows ?? 3,
      labels,
      inputLabel,
      inputLabelledby,
      describedBy,
      error,
      customValidity,
      behavior,
      locked: this.locked,
      status: this.status,
    }
  }
}

export interface MentionFieldBinding {
  onValueChange(value: string, mentions: MentionMatch[]): void
  onSelect?(item: MentionItem): void
  render(): void
}

const part = <T extends HTMLElement = HTMLElement>(root: HTMLElement, name: string) =>
  root.querySelector<T>(`.mention-field-${name}`)

function syncPopup(popup: HTMLElement | null, open: boolean): void {
  if (!popup?.isConnected) return
  if (typeof popup.showPopover === 'function') {
    try {
      if (popup.matches(':popover-open') === open) return
      if (open) popup.showPopover()
      else popup.hidePopover()
      return
    } catch {
      // Fall back to hidden attribute.
    }
  }
  popup.hidden = !open
}

/** Syncs the native textarea, hidden mentions input, validation message, and popup visibility. */
export function syncMentionField(root: HTMLElement, state: MentionFieldState): void {
  const { view } = state
  const textarea = part<HTMLTextAreaElement>(root, 'input')
  if (textarea) {
    if (textarea.value !== view.value) textarea.value = view.value
    textarea.setCustomValidity(view.customValidity)
  }
  const hidden = part<HTMLInputElement>(root, 'mentions')
  if (hidden && hidden.value !== view.mentionsJson) hidden.value = view.mentionsJson

  syncPopup(part(root, 'popup'), view.open)

  if (!state.revealActive || !view.open || !view.activeId) return
  const active = root.ownerDocument.getElementById(view.activeId)
  if (!active) return
  state.revealActive = false
  active.scrollIntoView?.({ block: 'nearest' })
}

/** Connects native textarea and listbox suggestion events to `MentionFieldState`. Returns cleanup. */
export function connectMentionField(
  root: HTMLElement,
  state: MentionFieldState,
  binding: MentionFieldBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events
  const resets = new Set<ReturnType<typeof setTimeout>>()

  const textarea = () => part<HTMLTextAreaElement>(root, 'input')
  const popup = () => part(root, 'popup')

  const refresh = () => {
    syncMentionField(root, state)
    binding.render()
  }

  const choose = (value?: string) => {
    const result = state.select(value)
    if (!result) return
    const field = textarea()
    if (field) {
      field.value = result.text
      field.setSelectionRange(result.caret, result.caret)
    }
    syncMentionField(root, state)
    binding.onSelect?.(result.item)
    binding.onValueChange(result.text, result.mentions)
    binding.render()
    field?.focus()
  }

  const control = part(root, 'control')
  const popupEl = popup()
  const inputEl = textarea()
  if (control && popupEl && inputEl?.id) {
    const anchor = `--um-${inputEl.id.replace(/[^\w-]/g, '-')}`
    control.style.setProperty('anchor-name', anchor)
    popupEl.style.setProperty('position-anchor', anchor)
  }

  root.addEventListener('input', event => {
    const field = textarea()
    if (!field || event.target !== field) return
    const text = field.value
    const caret = field.selectionStart ?? text.length
    const changed = state.input(text, caret)
    syncMentionField(root, state)
    if (changed) binding.onValueChange(text, state.view.mentions)
    binding.render()
  }, { signal })

  root.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    const option = event.target.closest<HTMLElement>('.mention-field-option')
    if (option?.dataset.value && root.contains(option)) {
      choose(option.dataset.value)
      return
    }
    const field = textarea()
    if (event.target === field && field) {
      state.updateCaret(field.value, field.selectionStart ?? field.value.length)
      refresh()
    }
  }, { signal })

  root.addEventListener('mousedown', event => {
    if (event.target instanceof Element && event.target.closest('.mention-field-option, .mention-field-empty')) {
      event.preventDefault()
    }
  }, { signal })

  root.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return
    const option = event.target.closest<HTMLElement>('.mention-field-option')
    if (!option?.dataset.value || option.dataset.active === 'true') return
    state.highlight(option.dataset.value)
    refresh()
  }, { signal })

  root.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
    if (event.target !== textarea()) return
    if (!state.open) return

    if (event.key === 'Escape') {
      event.preventDefault()
      state.dismiss()
      refresh()
      return
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      if (state.view.entries.some(entry => !entry.disabled)) {
        event.preventDefault()
        if (!event.repeat) choose()
      }
      return
    }
    const steps: Record<string, number> = {
      ArrowDown: 1,
      ArrowUp: -1,
      Home: Number.NEGATIVE_INFINITY,
      End: Number.POSITIVE_INFINITY,
    }
    const step = steps[event.key]
    if (step !== undefined) {
      event.preventDefault()
      state.move(step)
      refresh()
    }
  }, { signal })

  root.addEventListener('keyup', event => {
    const field = textarea()
    if (!field || event.target !== field) return
    if (inlineArrowStep(event.key, root) !== undefined) {
      state.updateCaret(field.value, field.selectionStart ?? field.value.length)
      refresh()
    }
  }, { signal })

  root.addEventListener('focusout', event => {
    if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return
    queueMicrotask(() => {
      if (signal.aborted) return
      if (root.contains(root.ownerDocument.activeElement)) return
      state.close()
      state.showValidation()
      refresh()
    })
  }, { signal })

  root.addEventListener('invalid', () => {
    state.showValidation()
    refresh()
  }, { capture: true, signal })

  const stopOutside = observeInteractOutside(() => [popup(), textarea()], () => {
    if (state.open) {
      state.close()
      refresh()
    }
  })
  signal.addEventListener('abort', stopOutside, { once: true })

  const form = root.closest('form')
  if (form) {
    form.addEventListener('submit', () => {
      state.showValidation()
      refresh()
    }, { signal })
    form.addEventListener('reset', event => {
      const task = setTimeout(() => {
        resets.delete(task)
        if (event.defaultPrevented) return
        state.reset()
        refresh()
      }, 0)
      resets.add(task)
    }, { signal })
    const readNoValidate = () => {
      if (state.noValidate === form.noValidate) return
      state.noValidate = form.noValidate
      refresh()
    }
    const observer = new MutationObserver(readNoValidate)
    observer.observe(form, { attributes: true, attributeFilter: ['novalidate'] })
    signal.addEventListener('abort', () => observer.disconnect(), { once: true })
    readNoValidate()
  }

  return () => {
    events.abort()
    for (const task of resets) clearTimeout(task)
    resets.clear()
    state.close()
  }
}
