import { mergeAriaIds } from './a11y.js'
import { connectFieldLifecycle } from './field-lifecycle.js'
import type { I18nContextValue } from './i18n/context.js'
import { labelTable, pageLocale } from './i18n/labels.js'
import { observeInteractOutside } from './interact-outside.js'
import { alternateSearchText, foldSearchText, normalizeApostrophes } from './search-text.js'
import type { ValidationBehavior } from './types.js'

/** One person or entity that can be inserted when typing a trigger such as `@`. */
export interface MentionItem {
  value: string
  label: string
  /** Text inserted after the trigger (e.g. `olena`). Must be unique. Defaults to `value`. */
  handle?: string
  /** Offers the item only after this trigger, for example people after `@` and topics after `#`. */
  trigger?: string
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
  /** Position in the text. A line break counts as one character here, but a browser submits it as two (`\r\n`). */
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
  loading: string
  /** Shown when `loadItems` fails. The next typed character tries again. */
  failed: string
  results: (count: number) => string
  inserted: (label: string) => string
  required: string
}

export interface MentionFieldOptions {
  value?: string
  defaultValue?: string
  /** People to offer. The field also recognizes them in a stored text, so pass them with `loadItems` too. */
  items?: readonly MentionItem[]
  /**
   * Loads people for the text after the trigger. The answer is shown as it is, without a filter.
   * The answer to an older query is ignored, and its `signal` is aborted.
   */
  loadItems?: (query: string, context: { trigger: string; signal: AbortSignal }) => Promise<readonly MentionItem[]>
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
  /** Texts of the page's locale provider. `labels` and the text props win over it. */
  i18n?: I18nContextValue
}

export interface MentionFieldView {
  value: string
  mentions: MentionMatch[]
  mentionsJson: string
  open: boolean
  /** Whether the popup has people to choose from, not only a message. */
  expanded: boolean
  /** Why the popup has no people: loading, failed, or nothing found. */
  message: string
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

const mentionFieldLabels = /* @__PURE__ */ labelTable<MentionFieldLabels>(({ t }) => ({
  field: t('mentionField.field', 'Message'),
  suggestions: t('mentionField.suggestions', 'Mention suggestions'),
  empty: t('mentionField.empty', 'No matching people.'),
  loading: t('mentionField.loading', 'Loading people…'),
  failed: t('mentionField.failed', 'Could not load people. Type to try again.'),
  results: count => t('mentionField.results', { one: '{count} suggestion available.', other: '{count} suggestions available.' }, { count }),
  inserted: label => t('mentionField.inserted', 'Mentioned {label}.', { label }),
  required: t('mentionField.required', 'Enter a message.'),
}))

/** Before the trigger stands the start of an email address, or a path such as `example.com/@olena`. */
const notBoundary = /(?:[\p{L}\p{M}\p{N}_][._%+-]*|\/)$/u
const atBoundary = (text: string, index: number, triggers: ReadonlySet<string>) =>
  !triggers.has(text[index - 1]!) && !notBoundary.test(text.slice(Math.max(0, index - 8), index))
/** The word goes on, so it is another handle: `@olena.koval` does not mention `olena`, nor `@мар'яна` `мар`. */
const wordGoesOn = /^[.’'-]?[\p{L}\p{M}\p{N}_]/u
const possessive = /^[’']s(?![\p{L}\p{N}])/u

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
      if (atBoundary(text, index, triggerSet)) {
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
  // Punctuation may follow a mention directly, unless it opens the next word.
  const needsSpace = after[0] === active.trigger || /^(?:$|[^\s\p{P}]|[\p{Ps}\p{Pi}])/u.test(after)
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

/** Case and the kind of apostrophe do not matter in a handle. */
const handleKey = (trigger: string, handle: string) => `${trigger}\n${normalizeApostrophes(handle.toLowerCase())}`

interface MentionIndex {
  items: Map<string, MentionItem>
  /** Lengths of the handles, the longest first. */
  lengths: number[]
}

/** With equal handles, the later item wins. */
function indexMentions(items: Iterable<MentionItem>): MentionIndex {
  const byHandle = new Map<string, MentionItem>()
  const lengths = new Set<number>()
  for (const item of items) {
    const handle = mentionToken(item)
    if (!handle) continue
    byHandle.set(handleKey(item.trigger ?? '', handle), item)
    lengths.add(handle.length)
  }
  return { items: byHandle, lengths: [...lengths].sort((a, b) => b - a) }
}

function findMentions(text: string, { items, lengths }: MentionIndex, triggers: readonly string[]): MentionMatch[] {
  const triggerSet = new Set(triggers.filter(token => token.length === 1))
  const matches: MentionMatch[] = []
  if (!items.size) return matches
  for (let start = 0; start < text.length; start += 1) {
    const trigger = text[start]!
    if (!triggerSet.has(trigger) || !atBoundary(text, start, triggerSet)) continue
    for (const length of lengths) {
      const end = start + 1 + length
      if (end > text.length) continue
      const handle = text.slice(start + 1, end)
      const item = items.get(handleKey(trigger, handle)) ?? items.get(handleKey('', handle))
      const after = text.slice(end, end + 4)
      if (!item || (wordGoesOn.test(after) && !possessive.test(after))) continue
      matches.push({ value: item.value, label: item.label, handle: mentionToken(item), trigger, start, end })
      start = end - 1
      break
    }
  }
  return matches
}

/** Scans `text` and returns all structured mentions matching the given `items`. */
export function extractMentions(
  text: string,
  items: readonly MentionItem[],
  triggers: readonly string[] = ['@'],
): MentionMatch[] {
  return findMentions(text, indexMentions(items), triggers)
}

interface FoldedMention {
  names: string[]
  keywords: string[]
  all: string
}

const foldedMentions = new WeakMap<MentionItem, FoldedMention>()

function foldMention(item: MentionItem, locale: string): FoldedMention {
  let folded = foldedMentions.get(item)
  if (!folded) {
    const fold = (text: string) => foldSearchText(text, locale)
    const names = [mentionToken(item), item.label].map(fold)
    const keywords = (item.keywords ?? []).map(fold)
    foldedMentions.set(item, folded = { names, keywords, all: [...names, fold(item.description ?? ''), ...keywords].join(' ') })
  }
  return folded
}

/** Filters and ranks mention items. When nothing matches, tries the query as typed on the other keyboard layout. */
export function filterMentionItems(
  items: readonly MentionItem[],
  query: string,
  locale = 'en',
  limit = 8,
): MentionItem[] {
  const find = (text: string): MentionItem[] => {
    const words = text.split(/\s+/)
    const ranks: MentionItem[][] = [[], [], [], []]
    for (const item of items) {
      const { names, keywords, all } = foldMention(item, locale)
      if (names.includes(text)) ranks[0]!.push(item)
      else if (names.some(name => name.startsWith(text))) ranks[1]!.push(item)
      else if (keywords.some(keyword => keyword.startsWith(text))) ranks[2]!.push(item)
      else if (words.every(word => all.includes(word))) ranks[3]!.push(item)
    }
    return ranks.flat().slice(0, limit)
  }
  const typed = query.trim()
  const folded = foldSearchText(typed, locale)
  if (!folded) return items.slice(0, limit)
  const matches = find(folded)
  const alternate = matches.length ? undefined : alternateSearchText(typed, locale)
  return alternate === undefined ? matches : find(alternate)
}

/** What moved the caret. A pasted text opens no suggestions, and a caret in a finished mention does not either. */
export type MentionCaretCause = 'type' | 'move' | 'paste'

/** A query that `loadItems` has to answer. */
export interface MentionRequest {
  query: string
  trigger: string
}

export interface MentionSelection {
  text: string
  caret: number
  item: MentionItem
  mentions: MentionMatch[]
  /** The typed part that `inserted` replaces. */
  start: number
  end: number
  inserted: string
}

/** Shared state machine for MentionField across all seven adapters. */
export class MentionFieldState {
  noValidate = false
  revealActive = false
  /** The owner or its framework may move the caret when it writes an accepted value back. */
  restoreCaret = false
  private readonly id: string
  private options: MentionFieldOptions
  private internalValue: string
  private activeMention: ActiveMention | undefined
  /** The text and caret for which `activeMention` was found. */
  private text: string | undefined
  private caret = -1
  private dismissedKey: string | undefined
  private activeValue: string | undefined
  private touched = false
  private status = ''
  private currentRequest: MentionRequest | undefined
  private loading = false
  private failed = false
  private loaded: readonly MentionItem[] = []
  /** Loaded people and, last, the chosen ones: the text keeps its mentions when the list of people changes. */
  private readonly remembered = new Map<string, MentionItem>()
  private readonly chosen = new Map<string, MentionItem>()
  private index: { items: readonly MentionItem[]; value: MentionIndex } | undefined

  constructor(id: string, options: MentionFieldOptions = {}) {
    this.id = id
    this.options = options
    this.internalValue = options.defaultValue ?? ''
  }

  private get locked(): boolean { return !!(this.options.disabled || this.options.readOnly) }
  private get locale(): string { return pageLocale(this.options.locale, this.options.i18n) ?? 'en' }
  private get triggers(): readonly string[] {
    return this.options.triggers?.length ? this.options.triggers : [this.options.trigger ?? '@']
  }
  private get items(): readonly MentionItem[] { return this.options.items ?? [] }
  private get labels(): MentionFieldLabels { return mentionFieldLabels(this.options.labels, this.options.i18n) }

  get controlled(): boolean { return this.options.value !== undefined }
  /** Line breaks are `\n`, as in the value of a textarea. */
  get value(): string { return (this.options.value ?? this.internalValue).replace(/\r\n?/g, '\n') }

  /** The mention being typed. An owner that shows another text than the typed one ends it. */
  private get active(): ActiveMention | undefined {
    return this.locked || this.value !== this.text ? undefined : this.activeMention
  }

  get open(): boolean {
    const { active } = this
    if (!active) return false
    // With spaces allowed, the rest of the sentence is a query too. It ends where nobody matches.
    return !/\s/.test(active.query) || this.loading || this.filtered().length > 0
  }

  /** The query to load people for. A new object for each query. */
  get request(): MentionRequest | undefined { return this.options.loadItems && this.active ? this.currentRequest : undefined }
  get loadItems(): MentionFieldOptions['loadItems'] { return this.options.loadItems }

  sync(options: MentionFieldOptions): void {
    this.options = options
    if (this.locked) this.close()
  }

  /** Replaces the text without a request to the owner. Has no effect on a controlled `value`. */
  setValue(value: string): void {
    this.internalValue = value
  }

  /** Takes over an edit of the textarea. */
  input(text: string, caret: number, cause: MentionCaretCause = 'type'): { changed: boolean; mentions: MentionMatch[] } {
    const changed = !this.locked && this.value !== text
    if (changed && !this.controlled) this.internalValue = text
    if (!this.locked) this.updateCaret(text, caret, cause)
    this.restoreCaret = this.controlled
    return { changed, mentions: this.mentionsIn(text) }
  }

  /** Looks for a mention at the caret. Returns whether anything moved. */
  updateCaret(text: string, caret: number, cause: MentionCaretCause = 'type'): boolean {
    if (text === this.text && caret === this.caret) return false
    this.text = text
    this.caret = caret
    this.restoreCaret = false
    const found = this.locked ? undefined : findActiveMention(text, caret, this.triggers, !!this.options.allowSpaces)
    const finished = found && this.mentionsIn(text).find(mention => mention.start === found.start)
    const key = found && `${found.start}:${found.trigger}`
    if (!found || cause === 'paste' || (finished && (finished.end < caret || cause === 'move'))) {
      this.close()
      return true
    }
    if (this.dismissedKey === key) return true
    this.dismissedKey = undefined
    if (this.options.loadItems && (found.query !== this.currentRequest?.query || found.trigger !== this.currentRequest.trigger)) {
      this.currentRequest = { query: found.query, trigger: found.trigger }
      this.loading = true
      this.failed = false
    }
    this.activeMention = found
    this.revealActive = true
    this.status = ''
    return true
  }

  /** Shows the people that `loadItems` found, or its failure when there are none. Ignores an answer to an older query. */
  finishLoad(request: MentionRequest, items: readonly MentionItem[] | undefined): boolean {
    if (request !== this.currentRequest) return false
    this.loading = false
    this.failed = !items
    this.loaded = items ?? []
    for (const item of this.loaded) this.remembered.set(item.value, item)
    this.index = undefined
    this.revealActive = true
    return true
  }

  /** The highlighted person, or the best match when nobody is. */
  private activeIn(matches: readonly MentionItem[]): MentionItem | undefined {
    return matches.find(item => item.value === this.activeValue && !item.disabled) ?? matches.find(item => !item.disabled)
  }

  dismiss(): void {
    const active = this.activeMention
    this.close()
    if (active) this.dismissedKey = `${active.start}:${active.trigger}`
  }

  close(): void {
    this.activeMention = undefined
    this.activeValue = undefined
    this.dismissedKey = undefined
    this.currentRequest = undefined
    this.loading = false
    this.failed = false
    this.loaded = []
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
    const index = matches.indexOf(this.activeIn(matches)!)
    this.activeValue = matches[Math.max(0, Math.min(matches.length - 1, index + step))]!.value
    this.revealActive = true
  }

  /** Selects the active (or specified) mention suggestion. */
  select(value?: string): MentionSelection | undefined {
    const { active } = this
    if (!active) return undefined
    const matches = this.filtered()
    const item = value === undefined ? this.activeIn(matches) : matches.find(entry => entry.value === value && !entry.disabled)
    if (!item) return undefined
    const { text, caret, match } = insertMention(this.value, active, item)
    this.chosen.set(handleKey(match.trigger, match.handle), { ...item, trigger: match.trigger })
    this.index = undefined
    if (!this.controlled) this.internalValue = text
    this.close()
    this.text = text
    this.caret = caret
    this.restoreCaret = this.controlled
    this.touched = true
    this.status = this.labels.inserted(item.label)
    return { text, caret, item, mentions: this.mentionsIn(text), start: active.start, end: active.end, inserted: text.slice(active.start, caret) }
  }

  /** Where the caret belongs in `text`, if that is the text that was typed last. */
  caretIn(text: string): number | undefined {
    return text === this.text && this.caret >= 0 ? this.caret : undefined
  }

  /** The whole mention that Backspace or Delete removes. A mention that is still being typed loses one character. */
  removableMention(text: string, caret: number, key: 'Backspace' | 'Delete'): MentionMatch | undefined {
    if (this.locked || this.open) return undefined
    return this.mentionsIn(text).find(mention => (key === 'Backspace' ? mention.end : mention.start) === caret)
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

  private mentionsIn(text: string): MentionMatch[] {
    const { items } = this
    if (this.index?.items !== items) {
      this.index = { items, value: indexMentions([...this.remembered.values(), ...items, ...this.chosen.values()]) }
    }
    return findMentions(text, this.index.value, this.triggers)
  }

  private filtered(): MentionItem[] {
    const { active } = this
    if (!active) return []
    const limit = this.options.maxSuggestions ?? 8
    if (this.options.loadItems && !this.loading) return this.loaded.slice(0, limit)
    // Until the answer comes, the people of the previous query stay, as far as they match.
    const items = this.options.loadItems ? this.loaded : this.items.filter(item => !item.trigger || item.trigger === active.trigger)
    return filterMentionItems(items, active.query, this.locale, limit)
  }

  get view(): MentionFieldView {
    const labels = this.labels
    const value = this.value
    const mentions = this.mentionsIn(value)
    const open = this.open
    const filtered = open ? this.filtered() : []
    const active = this.activeIn(filtered)?.value

    const trigger = this.activeMention?.trigger ?? this.triggers[0] ?? '@'
    const entries: MentionEntry[] = filtered.map((item, index) => ({
      ...item,
      id: `${this.id}-opt-${index}`,
      handleText: `${trigger}${mentionToken(item)}`,
      active: item.value === active,
    }))
    const activeEntry = entries.find(entry => entry.active)
    const message = !open || entries.length ? '' : this.loading ? labels.loading : this.failed ? labels.failed : labels.empty

    const behavior: ValidationBehavior = this.options.validationBehavior ?? (this.noValidate ? 'aria' : 'native')
    const validationError = this.options.required && !this.options.readOnly && !value.trim() ? labels.required : ''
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
      open,
      expanded: entries.length > 0,
      message,
      activeTrigger: open ? trigger : undefined,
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
      status: !open ? this.status : message || labels.results(entries.length),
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
  popup.hidden = !open
  if (typeof popup.showPopover === 'function') {
    try {
      if (popup.matches(':popover-open') === open) return
      if (open) popup.showPopover()
      else popup.hidePopover()
    } catch {
      // The hidden attribute alone is enough when the popover API is blocked.
    }
  }
}

/** Syncs the native textarea, hidden mentions input, validation message, and popup visibility. */
export function syncMentionField(root: HTMLElement, state: MentionFieldState): void {
  const { view } = state
  const textarea = part<HTMLTextAreaElement>(root, 'input')
  if (textarea) {
    const focused = root.ownerDocument.activeElement === textarea
    const caret = state.caretIn(view.value)
    if (textarea.value !== view.value) {
      const position = caret ?? textarea.selectionStart
      textarea.value = view.value
      if (focused) textarea.setSelectionRange(position, position)
    } else if (state.restoreCaret && focused && caret !== undefined && textarea.selectionStart !== caret) {
      textarea.setSelectionRange(caret, caret)
    }
    if (caret !== undefined) state.restoreCaret = false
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

/** Typing goes on faster than people can be loaded for every letter. */
const loadDelay = 150

/** Connects native textarea and listbox suggestion events to `MentionFieldState`. Returns cleanup. */
export function connectMentionField(
  root: HTMLElement,
  state: MentionFieldState,
  binding: MentionFieldBinding,
): () => void {
  const events = new AbortController()
  const { signal } = events

  const textarea = () => part<HTMLTextAreaElement>(root, 'input')
  const popup = () => part(root, 'popup')

  let request: MentionRequest | undefined
  let loading: AbortController | undefined
  let loadTimer: ReturnType<typeof setTimeout> | undefined
  /** Starts to load people for a new query, and stops when nobody waits for them. */
  const load = () => {
    const next = state.request
    if (next === request) return
    const wait = request ? loadDelay : 0
    request = next
    loading?.abort()
    clearTimeout(loadTimer)
    if (!next) return
    const controller = loading = new AbortController()
    const finish = (items?: readonly MentionItem[]) => {
      if (!controller.signal.aborted && state.finishLoad(next, items)) refresh()
    }
    const run = async () => state.loadItems!(next.query, { trigger: next.trigger, signal: controller.signal })
    const start = () => { void run().then(finish, () => finish()) }
    if (wait) loadTimer = setTimeout(start, wait)
    else start()
  }
  signal.addEventListener('abort', () => {
    loading?.abort()
    clearTimeout(loadTimer)
  }, { once: true })

  const refresh = () => {
    load()
    syncMentionField(root, state)
    binding.render()
  }

  const close = () => {
    if (!state.open) return
    state.close()
    refresh()
  }

  let inserting = false
  /** Inserts text as if it was typed, so that the browser can undo it and the form learns about it. */
  const insert = (field: HTMLTextAreaElement, { start, end, inserted, text, caret }: MentionSelection) => {
    inserting = true
    field.focus()
    field.setSelectionRange(start, end)
    let typed = false
    // Deprecated, but nothing else adds to the undo history of a textarea.
    try { typed = root.ownerDocument.execCommand?.('insertText', false, inserted) ?? false } catch { /* It is blocked. */ }
    if (field.value !== text) {
      field.value = text
      typed = false
    }
    field.setSelectionRange(caret, caret)
    if (!typed) field.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: inserted }))
    inserting = false
  }

  const choose = (value?: string) => {
    const result = state.select(value)
    if (!result) return
    const field = textarea()
    if (field) insert(field, result)
    if (!state.controlled) syncMentionField(root, state)
    binding.onSelect?.(result.item)
    binding.onValueChange(result.text, result.mentions)
    load()
    binding.render()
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
    if (!inserting) {
      const { inputType = '' } = event as InputEvent
      const cause = inputType.startsWith('insertFrom') ? 'paste' : /^(?:delete|history)/.test(inputType) ? 'move' : 'type'
      const { changed, mentions } = state.input(field.value, field.selectionStart, cause)
      // The owner of a controlled field first says what its text is.
      if (!state.controlled) syncMentionField(root, state)
      if (changed) binding.onValueChange(field.value, mentions)
      load()
      binding.render()
    } else if (!state.controlled) syncMentionField(root, state)
  }, { signal })

  const moved = () => {
    const field = textarea()
    if (!field) return
    const { value, selectionStart, selectionEnd } = field
    if (state.updateCaret(value, selectionStart === selectionEnd ? selectionStart : -1, 'move')) refresh()
  }

  root.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    const option = event.target.closest<HTMLElement>('.mention-field-option')
    if (option?.dataset.value && root.contains(option)) choose(option.dataset.value)
    else if (event.target === textarea()) moved()
  }, { signal })

  root.addEventListener('mousedown', event => {
    if (event.target instanceof Element && event.target.closest('.mention-field-popup')) event.preventDefault()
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
    const field = textarea()
    // Combinations belong to the text and the application, for example Ctrl+Enter to send.
    if (!field || event.target !== field || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    const { key } = event
    if (key === 'Backspace' || key === 'Delete') {
      const mention = field.selectionStart === field.selectionEnd && state.removableMention(field.value, field.selectionStart, key)
      // The browser deletes the selection, so its undo works.
      if (mention) field.setSelectionRange(mention.start, mention.end)
      return
    }
    if (!state.open) return
    if (key === 'Escape') {
      event.preventDefault()
      state.dismiss()
      refresh()
      return
    }
    if (!state.view.entries.some(entry => !entry.disabled)) return
    if (key === 'Enter' || key === 'Tab') {
      event.preventDefault()
      if (!event.repeat) choose()
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      state.move(key === 'ArrowDown' ? 1 : -1)
      refresh()
    }
  }, { signal })

  root.addEventListener('keyup', event => {
    if (event.target === textarea() && /^(?:Arrow|Home|End|Page)/.test(event.key)) moved()
  }, { signal })

  const validate = () => {
    state.showValidation()
    refresh()
  }
  root.closest('form')?.addEventListener('submit', validate, { signal })
  connectFieldLifecycle(root, signal, {
    leave: () => {
      state.close()
      validate()
    },
    invalid: validate,
    reset: () => {
      state.reset()
      refresh()
    },
    noValidateChange: noValidate => {
      if (state.noValidate === noValidate) return
      state.noValidate = noValidate
      refresh()
    },
  })

  const stopOutside = observeInteractOutside(() => [popup(), textarea()], close)
  signal.addEventListener('abort', stopOutside, { once: true })

  return () => {
    events.abort()
    state.close()
  }
}
