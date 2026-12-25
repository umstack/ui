import { inlineArrowStep } from './direction.js'
import { observeInteractOutside } from './interact-outside.js'
import type { Size } from './types.js'

export interface ReactionItem {
  id: string
  emoji: string
  label: string
  count: number
  reacted?: boolean
  disabled?: boolean
}

export interface ReactionOption {
  id: string
  emoji: string
  label: string
}

export interface ReactionBarLabels {
  groupLabel: string
  addLabel: string
  pickerLabel: string
  itemLabel: (item: ReactionItem) => string
  addedAnnouncement: (item: ReactionItem) => string
  removedAnnouncement: (item: ReactionItem) => string
}

export interface ReactionBarOptions {
  reactions?: readonly ReactionItem[]
  defaultReactions?: readonly ReactionItem[]
  availableReactions?: readonly ReactionOption[]
  allowAdd?: boolean
  disabled?: boolean
  size?: Size
  locale?: string
  labels?: Partial<ReactionBarLabels>
  onToggle?: (item: ReactionItem, next: ReactionItem[]) => void
  onAdd?: (option: ReactionOption, next: ReactionItem[]) => void
  onReactionsChange?: (next: ReactionItem[]) => void
}

function pluralRule(count: number, locale: string | undefined): Intl.LDMLPluralRule {
  try {
    return new Intl.PluralRules(locale).select(count)
  } catch {
    return new Intl.PluralRules('en').select(count)
  }
}

function formatReactionCount(count: number, locale: string | undefined): string {
  const rule = pluralRule(count, locale)
  return `${count} ${rule === 'one' ? 'reaction' : 'reactions'}`
}

export function defaultReactionBarLabels(locale?: string): ReactionBarLabels {
  return {
    groupLabel: 'Reactions',
    addLabel: 'Add reaction',
    pickerLabel: 'Choose a reaction',
    itemLabel: item => `${item.label}, ${formatReactionCount(item.count, locale)}${item.reacted ? ', selected' : ''}`,
    addedAnnouncement: item => `Added ${item.label}, ${formatReactionCount(item.count, locale)}`,
    removedAnnouncement: item => `Removed ${item.label}, ${formatReactionCount(item.count, locale)}`,
  }
}

export function resolveReactionBarLabels(
  locale: string | undefined,
  overrides: Partial<ReactionBarLabels> | undefined,
): ReactionBarLabels {
  const defaults = defaultReactionBarLabels(locale)
  return { ...defaults, ...overrides }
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

let reactionBarIdCounter = 0

/**
 * Shared DOM controller for ReactionBar across all adapters.
 * Preserves chip button focus during updates, supports RTL arrow navigation,
 * controlled/uncontrolled state, an accessible add-reaction picker, and polite announcements.
 */
export class ReactionBarController {
  private readonly root: HTMLElement
  private readonly getOptions: () => ReactionBarOptions
  private readonly pickerId = `um-reaction-picker-${++reactionBarIdCounter}`
  private readonly listEl = document.createElement('div')
  private readonly addWrapper = document.createElement('div')
  private readonly addButton = document.createElement('button')
  private readonly pickerEl = document.createElement('div')
  private readonly liveEl = document.createElement('span')
  private readonly chips = new Map<string, { button: HTMLButtonElement; emoji: HTMLSpanElement; count: HTMLSpanElement }>()
  private uncontrolled: ReactionItem[] = []
  private initialized = false
  private pickerOpen = false
  private stopOutside: (() => void) | undefined
  private connected = false

  constructor(root: HTMLElement, getOptions: () => ReactionBarOptions) {
    this.root = root
    this.getOptions = getOptions

    this.listEl.className = 'reaction-bar-list'

    this.addWrapper.className = 'reaction-bar-add-wrapper'
    this.addButton.type = 'button'
    this.addButton.className = 'reaction-bar-add'
    this.addButton.textContent = '+'
    this.addButton.setAttribute('aria-haspopup', 'true')
    this.addButton.setAttribute('aria-expanded', 'false')
    this.addButton.setAttribute('aria-controls', this.pickerId)

    this.pickerEl.id = this.pickerId
    this.pickerEl.className = 'reaction-bar-picker'
    this.pickerEl.setAttribute('role', 'group')
    this.pickerEl.hidden = true

    this.addWrapper.append(this.addButton, this.pickerEl)

    this.liveEl.className = 'reaction-bar-live'
    this.liveEl.setAttribute('aria-live', 'polite')
    this.liveEl.setAttribute('aria-atomic', 'true')
  }

  private readonly onAddClick = () => {
    const options = this.getOptions()
    if (options.disabled) return
    this.setPickerOpen(!this.pickerOpen, true)
  }

  private readonly onRootKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && this.pickerOpen) {
      event.preventDefault()
      this.setPickerOpen(false, false)
      this.addButton.focus()
      return
    }
    const target = event.target as HTMLElement | null
    if (!target) return

    if (this.pickerOpen && this.pickerEl.contains(target)) {
      const buttons = [...this.pickerEl.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]
      this.moveFocus(event, target, buttons)
      return
    }

    if (target.closest('.reaction-bar-list') || target === this.addButton) {
      const buttons = [
        ...this.listEl.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
        ...(!this.addWrapper.hidden && !this.addButton.disabled ? [this.addButton] : []),
      ]
      this.moveFocus(event, target, buttons)
    }
  }

  private moveFocus(event: KeyboardEvent, target: HTMLElement, buttons: HTMLButtonElement[]) {
    if (buttons.length === 0) return
    const index = buttons.indexOf(target as HTMLButtonElement)
    if (index === -1) return
    const step = inlineArrowStep(event.key, this.root)
    if (step !== undefined) {
      event.preventDefault()
      const next = (index + step + buttons.length) % buttons.length
      buttons[next]?.focus()
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      buttons[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      buttons[buttons.length - 1]?.focus()
    }
  }

  connect() {
    if (this.connected) return
    this.connected = true
    const options = this.getOptions()
    if (!this.initialized) {
      this.uncontrolled = [...(options.defaultReactions ?? options.reactions ?? [])]
      this.initialized = true
    }
    this.root.replaceChildren(this.listEl, this.addWrapper, this.liveEl)
    this.addButton.addEventListener('click', this.onAddClick)
    this.root.addEventListener('keydown', this.onRootKeyDown)
    this.sync()
  }

  sync() {
    if (!this.connected) return
    const options = this.getOptions()
    const labels = resolveReactionBarLabels(options.locale, options.labels)
    const items = this.currentItems(options)
    const disabled = Boolean(options.disabled)

    this.root.setAttribute('role', 'group')
    this.root.setAttribute('aria-label', labels.groupLabel)
    this.root.dataset.size = options.size ?? 'md'
    if (disabled) this.root.dataset.disabled = ''
    else delete this.root.dataset.disabled

    this.syncChips(items, disabled, labels)
    this.syncAddPicker(options, disabled, labels)
  }

  disconnect() {
    this.connected = false
    this.setPickerOpen(false, false)
    this.addButton.removeEventListener('click', this.onAddClick)
    this.root.removeEventListener('keydown', this.onRootKeyDown)
    this.chips.clear()
    this.listEl.replaceChildren()
    this.pickerEl.replaceChildren()
    this.root.replaceChildren()
  }

  private currentItems(options: ReactionBarOptions): readonly ReactionItem[] {
    return options.reactions !== undefined ? options.reactions : this.uncontrolled
  }

  private syncChips(items: readonly ReactionItem[], barDisabled: boolean, labels: ReactionBarLabels) {
    const activeIds = new Set<string>()
    const orderedNodes: HTMLButtonElement[] = []

    for (const item of items) {
      activeIds.add(item.id)
      let entry = this.chips.get(item.id)
      if (!entry) {
        const button = document.createElement('button')
        button.type = 'button'
        button.className = 'reaction-chip'
        button.dataset.reactionId = item.id
        const emoji = document.createElement('span')
        emoji.className = 'reaction-chip-emoji'
        emoji.setAttribute('aria-hidden', 'true')
        const count = document.createElement('span')
        count.className = 'reaction-chip-count'
        count.setAttribute('aria-hidden', 'true')
        button.append(emoji, count)
        button.addEventListener('click', () => this.handleToggle(item.id))
        entry = { button, emoji, count }
        this.chips.set(item.id, entry)
      }
      const isDisabled = barDisabled || Boolean(item.disabled)
      const isReacted = Boolean(item.reacted)
      entry.button.disabled = isDisabled
      entry.button.setAttribute('aria-pressed', isReacted ? 'true' : 'false')
      entry.button.setAttribute('aria-label', labels.itemLabel(item))
      if (isReacted) entry.button.dataset.reacted = 'true'
      else delete entry.button.dataset.reacted
      if (entry.emoji.textContent !== item.emoji) entry.emoji.textContent = item.emoji
      const countText = String(Math.max(0, item.count))
      if (entry.count.textContent !== countText) entry.count.textContent = countText
      orderedNodes.push(entry.button)
    }

    for (const [id, entry] of this.chips) {
      if (!activeIds.has(id)) {
        entry.button.remove()
        this.chips.delete(id)
      }
    }

    // Reconcile DOM order without detaching focused buttons unnecessarily.
    for (let i = 0; i < orderedNodes.length; i++) {
      const desired = orderedNodes[i]!
      const current = this.listEl.children[i]
      if (current !== desired) {
        this.listEl.insertBefore(desired, current ?? null)
      }
    }
  }

  private syncAddPicker(options: ReactionBarOptions, barDisabled: boolean, labels: ReactionBarLabels) {
    const available = options.availableReactions ?? []
    const showAdd = Boolean(options.allowAdd ?? available.length > 0) && available.length > 0
    this.addWrapper.hidden = !showAdd
    this.addButton.disabled = barDisabled
    this.addButton.setAttribute('aria-label', labels.addLabel)
    this.pickerEl.setAttribute('aria-label', labels.pickerLabel)

    if (!showAdd || barDisabled) {
      this.setPickerOpen(false, false)
      return
    }

    const existingNodes: HTMLButtonElement[] = []
    for (const option of available) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'reaction-picker-option'
      btn.dataset.reactionId = option.id
      btn.setAttribute('aria-label', option.label)
      btn.title = option.label
      btn.textContent = option.emoji
      btn.addEventListener('click', () => this.handleAdd(option))
      existingNodes.push(btn)
    }
    this.pickerEl.replaceChildren(...existingNodes)
  }

  private handleToggle(id: string) {
    const options = this.getOptions()
    if (options.disabled) return
    const items = this.currentItems(options)
    const { item, next } = toggleReactionItem(items, id)
    if (!item) return

    if (options.reactions === undefined) {
      this.uncontrolled = next
      this.sync()
    }
    const labels = resolveReactionBarLabels(options.locale, options.labels)
    this.announce(item.reacted ? labels.addedAnnouncement(item) : labels.removedAnnouncement(item))
    options.onToggle?.(item, next)
    options.onReactionsChange?.(next)
  }

  private handleAdd(option: ReactionOption) {
    const options = this.getOptions()
    if (options.disabled) return
    const items = this.currentItems(options)
    const { item, next } = addReactionOption(items, option)
    if (!item) return

    this.setPickerOpen(false, false)
    if (options.reactions === undefined) {
      this.uncontrolled = next
      this.sync()
    }
    const labels = resolveReactionBarLabels(options.locale, options.labels)
    this.announce(item.reacted ? labels.addedAnnouncement(item) : labels.removedAnnouncement(item))
    options.onAdd?.(option, next)
    options.onReactionsChange?.(next)
    this.chips.get(item.id)?.button.focus()
  }

  private setPickerOpen(open: boolean, focusFirst: boolean) {
    if (this.pickerOpen === open) return
    this.pickerOpen = open
    this.pickerEl.hidden = !open
    this.addButton.setAttribute('aria-expanded', open ? 'true' : 'false')
    this.stopOutside?.()
    this.stopOutside = undefined
    if (open) {
      this.stopOutside = observeInteractOutside(() => [this.addWrapper], () => {
        this.setPickerOpen(false, false)
      })
      if (focusFirst) {
        this.pickerEl.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
      }
    }
  }

  private announce(message: string) {
    this.liveEl.textContent = ''
    this.liveEl.textContent = message
  }
}
