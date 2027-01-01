import { Announcer } from './announcer.js'
import { inlineArrowStep } from './direction.js'
import type { I18nContextValue } from './i18n/context.js'
import { englishI18n, pageLocale } from './i18n/labels.js'
import { observeInteractOutside } from './interact-outside.js'
import { createNumberFormat } from './number-format.js'
import type { Size } from './types.js'

export interface ReactionItem {
  id: string
  emoji: string
  label: string
  count: number
  /** The current user is one of the people in `count`. */
  reacted?: boolean
  disabled?: boolean
  /** Other people who reacted. Shown on hover and focus. May be shorter than `count`. */
  names?: readonly string[]
}

export interface ReactionOption {
  id: string
  emoji: string
  label: string
}

/** Every string the component adds. Translate all of them for another language. */
export interface ReactionBarLabels {
  groupLabel: string
  addLabel: string
  pickerLabel: string
  /** Accessible name of a reaction. The pressed state is announced separately. */
  itemLabel: (item: ReactionItem) => string
  addedAnnouncement: (item: ReactionItem) => string
  removedAnnouncement: (item: ReactionItem) => string
  /** Who reacted. `more` counts the people without a name here. */
  reactedBy: (names: readonly string[], more: number, reacted: boolean) => string
}

export interface ReactionBarOptions {
  reactions?: readonly ReactionItem[]
  defaultReactions?: readonly ReactionItem[]
  availableReactions?: readonly ReactionOption[]
  allowAdd?: boolean
  disabled?: boolean
  size?: Size
  /** Language of the numbers. Defaults to `en-US` on both server and client, so hydration matches. */
  locale?: string
  labels?: Partial<ReactionBarLabels>
  onToggle?: (item: ReactionItem, next: ReactionItem[]) => void
  onAdd?: (option: ReactionOption, next: ReactionItem[]) => void
  onReactionsChange?: (next: ReactionItem[]) => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

/** The texts of the bar: in English, or in the language of `i18n`. The digits follow `locale`. */
export function defaultReactionBarLabels(locale?: string, i18n: I18nContextValue = englishI18n): ReactionBarLabels {
  const { t } = i18n
  const number = createNumberFormat(pageLocale(locale, i18n))
  const people = ({ label, count }: ReactionItem) =>
    t('reactionBar.item', { one: '{label}, {total} reaction', other: '{label}, {total} reactions' }, { count, label, total: number.format(count) })
  return {
    groupLabel: t('reactionBar.group', 'Reactions'),
    addLabel: t('reactionBar.add', 'Add reaction'),
    pickerLabel: t('reactionBar.picker', 'Choose a reaction'),
    itemLabel: people,
    addedAnnouncement: item => t('reactionBar.added', 'Added {item}', { item: people(item) }),
    removedAnnouncement: item => t('reactionBar.removed', 'Removed {item}', { item: people(item) }),
    // The "and" of the list is in the language of the words, so that a page without a translation does not mix two.
    reactedBy: (names, more, reacted) => new Intl.ListFormat(i18n.raw('reactionBar.more') === undefined ? 'en' : i18n.locale).format([
      ...(reacted ? [t('reactionBar.you', 'You')] : []),
      ...names,
      ...(more > 0 ? [t('reactionBar.more', '{total} more', { total: number.format(more) })] : []),
    ]),
  }
}

export function resolveReactionBarLabels(
  locale: string | undefined,
  overrides: Partial<ReactionBarLabels> | undefined,
  i18n?: I18nContextValue,
): ReactionBarLabels {
  return { ...defaultReactionBarLabels(locale, i18n), ...overrides }
}

/** Immutably toggle a reaction item by id, clamping count >= 0. */
export function toggleReactionItem(
  items: readonly ReactionItem[],
  id: string,
): { item: ReactionItem | null; next: ReactionItem[] } {
  let updated: ReactionItem | null = null
  const next = items.map(item => {
    if (item.id !== id || item.disabled) return item
    const reacted = !item.reacted
    const count = Math.max(0, item.count + (reacted ? 1 : -1))
    updated = { ...item, reacted, count }
    return updated
  })
  return { item: updated, next }
}

/** Add an option from the picker or toggle it if already present. */
export function addReactionOption(
  items: readonly ReactionItem[],
  option: ReactionOption,
): { item: ReactionItem | null; next: ReactionItem[]; added: boolean } {
  const existing = items.find(item => item.id === option.id)
  if (existing) {
    if (existing.disabled) return { item: null, next: [...items], added: false }
    const { item, next } = toggleReactionItem(items, option.id)
    return { item, next, added: false }
  }
  const created: ReactionItem = {
    id: option.id,
    emoji: option.emoji,
    label: option.label,
    count: 1,
    reacted: true,
  }
  return { item: created, next: [...items, created], added: true }
}

const MAX_SHOWN_NAMES = 10

export interface ReactionChipView {
  /** Reaction id, also the key of the chip. */
  id: string
  emoji: string
  count: string
  label: string
  pressed: boolean
  disabled: boolean
  tooltipId: string
  /** Who reacted, or an empty string when no names are known. */
  people: string
}

export interface ReactionPickerOptionView extends ReactionOption {
  pressed: boolean
  disabled: boolean
}

export interface ReactionBarView {
  groupLabel: string
  size: Size
  disabled: boolean
  chips: ReactionChipView[]
  canAdd: boolean
  addLabel: string
  pickerId: string
  pickerLabel: string
  pickerOpen: boolean
  options: ReactionPickerOptionView[]
}

export type ReactionBarChange =
  | { type: 'toggle'; item: ReactionItem; reactions: ReactionItem[] }
  | { type: 'add'; option: ReactionOption; item: ReactionItem; reactions: ReactionItem[] }

/** Values and render model of a ReactionBar. Every adapter renders `view` as native markup, also on the server. */
export class ReactionBarState {
  readonly id: string
  private options: ReactionBarOptions
  private internal: readonly ReactionItem[]
  private open = false
  /** Requested by the user, but not yet accepted by a controlled owner. */
  private pending: ReactionItem | undefined
  /** The last change that was announced. The owner may still take it back, for example when saving fails. */
  private settled: ReactionItem | undefined

  constructor(id: string, options: ReactionBarOptions) {
    this.id = id
    this.options = options
    this.internal = options.defaultReactions ?? options.reactions ?? []
  }

  get reactions(): readonly ReactionItem[] { return this.options.reactions ?? this.internal }
  get pickerOpen(): boolean { return this.open }

  sync(options: ReactionBarOptions): void {
    this.options = options
    if (!this.canAdd || options.disabled) this.open = false
  }

  setPickerOpen(open: boolean): void {
    this.open = open && this.canAdd && !this.options.disabled
  }

  toggle(id: string): ReactionBarChange | undefined {
    if (this.options.disabled) return
    const { item, next } = toggleReactionItem(this.reactions, id)
    if (!item) return
    this.request(item, next)
    return { type: 'toggle', item, reactions: next }
  }

  /** Picks an option. A reaction that is already there is toggled, so a second pick takes it back. */
  pick(id: string): ReactionBarChange | undefined {
    const option = this.options.availableReactions?.find(entry => entry.id === id)
    if (this.options.disabled || !option) return
    const { item, next } = addReactionOption(this.reactions, option)
    if (!item) return
    this.open = false
    this.request(item, next)
    return { type: 'add', option, item, reactions: next }
  }

  /** Text for screen readers once the owner accepts a change, and again if the owner takes it back. */
  takeAnnouncement(): string {
    const { pending, settled } = this
    const labels = resolveReactionBarLabels(this.options.locale, this.options.labels, this.options.i18n)
    const isReacted = (id: string) => !!this.reactions.find(item => item.id === id)?.reacted
    if (pending && isReacted(pending.id) === !!pending.reacted) {
      this.pending = undefined
      this.settled = this.reactions.find(item => item.id === pending.id) ?? pending
    } else if (settled && isReacted(settled.id) !== !!settled.reacted) {
      this.settled = undefined
      const item = this.reactions.find(entry => entry.id === settled.id)
        ?? { ...settled, reacted: false, count: Math.max(0, settled.count - 1) }
      return item.reacted ? labels.addedAnnouncement(item) : labels.removedAnnouncement(item)
    } else {
      return ''
    }
    return this.settled.reacted ? labels.addedAnnouncement(this.settled) : labels.removedAnnouncement(this.settled)
  }

  get view(): ReactionBarView {
    const { options, id, reactions } = this
    const labels = resolveReactionBarLabels(options.locale, options.labels, options.i18n)
    const format = createNumberFormat(pageLocale(options.locale, options.i18n))
    const disabled = !!options.disabled
    const byId = new Map(reactions.map(item => [item.id, item]))
    return {
      groupLabel: labels.groupLabel,
      size: options.size ?? 'md',
      disabled,
      chips: [...byId.values()].map((item): ReactionChipView => {
        const count = Math.max(0, item.count)
        const names = item.names?.slice(0, MAX_SHOWN_NAMES) ?? []
        const reacted = !!item.reacted
        return {
          id: item.id,
          emoji: item.emoji,
          count: format.format(count),
          label: labels.itemLabel(item),
          pressed: reacted,
          disabled: disabled || !!item.disabled,
          tooltipId: `${id}-${encodeURIComponent(item.id)}-people`,
          people: names.length ? labels.reactedBy(names, Math.max(0, count - names.length - (reacted ? 1 : 0)), reacted) : '',
        }
      }),
      canAdd: this.canAdd,
      addLabel: labels.addLabel,
      pickerId: `${id}-picker`,
      pickerLabel: labels.pickerLabel,
      pickerOpen: this.open,
      options: (options.availableReactions ?? []).map(option => ({
        ...option,
        pressed: !!byId.get(option.id)?.reacted,
        disabled: disabled || !!byId.get(option.id)?.disabled,
      })),
    }
  }

  private get canAdd() { return this.options.allowAdd !== false && !!this.options.availableReactions?.length }

  private request(item: ReactionItem, next: ReactionItem[]) {
    if (!this.options.reactions) this.internal = next
    this.pending = item
    this.settled = undefined
  }
}

export interface ReactionBarBinding {
  handlers(): Pick<ReactionBarOptions, 'onToggle' | 'onAdd' | 'onReactionsChange'>
  /** Renders the current `state.view`, then calls `update()`. */
  render(): void
}

/**
 * Pointer, keyboard, focus, and announcements of a rendered ReactionBar. Events are delegated, so the adapter only
 * renders markup. Call `dispose` on unmount.
 */
export class ReactionBarController {
  private readonly events = new AbortController()
  private readonly announcer = new Announcer()
  private stopOutside: (() => void) | undefined
  private focusNext: 'option' | 'add' | undefined
  /** Place of the focused chip, to stay nearby when the owner removes that reaction. */
  private focusedChip: { element: Element; index: number } | undefined

  constructor(
    private readonly root: HTMLElement,
    private readonly state: ReactionBarState,
    private readonly binding: ReactionBarBinding,
  ) {
    const { signal } = this.events
    root.addEventListener('click', event => this.click(event), { signal })
    root.addEventListener('keydown', event => this.keydown(event), { signal })
    root.addEventListener('focusin', event => {
      const index = this.chips().indexOf(event.target as HTMLButtonElement)
      this.focusedChip = index < 0 ? undefined : { element: event.target as Element, index }
    }, { signal })
    root.addEventListener('focusout', event => {
      const target = event.target as Element
      // Some browsers also report the removal of a focused element.
      if (target.isConnected) this.focusedChip = undefined
      target.closest('.reaction-chip-wrapper')?.removeAttribute('data-dismissed')
      const next = event.relatedTarget
      if (state.pickerOpen && next instanceof Node && !this.query('.reaction-bar-add-wrapper')?.contains(next)) this.setOpen(false)
    }, { signal })
    root.addEventListener('pointerout', event => {
      const wrapper = (event.target as Element).closest('.reaction-chip-wrapper')
      if (wrapper && !wrapper.contains(event.relatedTarget as Node | null)) wrapper.removeAttribute('data-dismissed')
    }, { signal })
    this.update()
  }

  /** Call after every render. Moves the focus and announces accepted changes. */
  update(): void {
    const { focusNext, focusedChip, state } = this
    if (state.pickerOpen) {
      this.stopOutside ??= observeInteractOutside(() => [this.query('.reaction-bar-add-wrapper')], () => this.setOpen(false))
    } else {
      this.stopOutside?.()
      this.stopOutside = undefined
    }
    this.focusNext = undefined
    if (focusNext === 'option') this.query('.reaction-picker-option:not(:disabled)')?.focus()
    if (focusNext === 'add') this.query('.reaction-bar-add')?.focus()
    if (focusedChip && !focusedChip.element.isConnected) {
      this.focusedChip = undefined
      const { activeElement } = document
      const chips = this.chips()
      if (!activeElement || activeElement === document.body) {
        (chips[Math.min(focusedChip.index, chips.length - 1)] ?? this.query('.reaction-bar-add:not(:disabled)'))?.focus()
      }
    }
    const message = state.takeAnnouncement()
    if (message) this.announcer.announce(message)
  }

  dispose(): void {
    this.events.abort()
    this.announcer.dispose()
    this.stopOutside?.()
    this.stopOutside = undefined
  }

  private click(event: MouseEvent) {
    const button = (event.target as Element).closest('button')
    if (!button || button.disabled) return
    if (button.matches('.reaction-bar-add')) {
      this.setOpen(!this.state.pickerOpen, 'option')
      return
    }
    const id = button.dataset.reactionId
    if (id === undefined) return
    const picking = button.matches('.reaction-picker-option')
    const change = picking ? this.state.pick(id) : this.state.toggle(id)
    if (!change) return
    // The picker is hidden next, which would drop the focus.
    if (picking) this.focusNext = 'add'
    const { onToggle, onAdd, onReactionsChange } = this.binding.handlers()
    if (change.type === 'add') onAdd?.(change.option, change.reactions)
    else onToggle?.(change.item, change.reactions)
    onReactionsChange?.(change.reactions)
    this.binding.render()
  }

  private keydown(event: KeyboardEvent) {
    if (event.defaultPrevented) return
    const target = event.target as HTMLElement
    if (event.key === 'Escape') {
      const wrapper = target.closest('.reaction-chip-wrapper')
      if (this.state.pickerOpen) this.setOpen(false, 'add')
      else if (wrapper?.querySelector('[role="tooltip"]') && !wrapper.hasAttribute('data-dismissed')) wrapper.setAttribute('data-dismissed', '')
      else return
      event.preventDefault()
      return
    }
    const buttons = target.closest('.reaction-bar-picker')
      ? this.all('.reaction-picker-option:not(:disabled)')
      : this.all('.reaction-chip:not(:disabled), .reaction-bar-add:not(:disabled)')
    const index = buttons.indexOf(target as HTMLButtonElement)
    if (index < 0) return
    const step = inlineArrowStep(event.key, this.root)
    const next = step !== undefined ? (index + step + buttons.length) % buttons.length
      : event.key === 'Home' ? 0
        : event.key === 'End' ? buttons.length - 1 : undefined
    if (next === undefined) return
    event.preventDefault()
    buttons[next]!.focus()
  }

  private setOpen(open: boolean, focus?: 'option' | 'add') {
    if (open === this.state.pickerOpen) return
    this.state.setPickerOpen(open)
    this.focusNext = open || focus === 'add' ? focus : undefined
    this.binding.render()
  }

  private chips() { return this.all('.reaction-chip:not(:disabled)') }
  private query(selector: string) { return this.root.querySelector<HTMLButtonElement>(selector) }
  private all(selector: string) { return [...this.root.querySelectorAll<HTMLButtonElement>(selector)] }
}
