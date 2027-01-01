import '@umstack/core/css/reaction-bar'
import {
  ReactionBarController,
  ReactionBarState,
  type ReactionBarLabels,
  type ReactionBarOptions,
  type ReactionChipView,
  type ReactionItem,
  type ReactionOption,
  type Size,
} from '@umstack/core'
import { arrange, element, setAttr, setData, setText } from './dom.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

let reactionBarId = 0

export class UmReactionBar extends HTMLElement {
  static observedAttributes = ['reactions', 'default-reactions', 'available-reactions', 'allow-add', 'disabled', 'size', 'locale']

  private _reactions: readonly ReactionItem[] | undefined
  private _defaultReactions: readonly ReactionItem[] | undefined
  private _availableReactions: readonly ReactionOption[] | undefined
  private _labels: Partial<ReactionBarLabels> | undefined
  private _onToggle: ReactionBarOptions['onToggle']
  private _onAdd: ReactionBarOptions['onAdd']
  private _onReactionsChange: ReactionBarOptions['onReactionsChange']
  private readonly root = element('div', 'reaction-bar')
  private readonly chips = new Map<string, HTMLElement>()
  private readonly addWrapper = element('span', 'reaction-bar-add-wrapper')
  private readonly addButton = element('button', 'reaction-bar-add')
  private readonly picker = element('span', 'reaction-bar-picker')
  private readonly options = new Map<string, HTMLButtonElement>()
  private state: ReactionBarState | undefined
  private controller: ReactionBarController | undefined
  private stopI18n: (() => void) | undefined

  get reactions(): readonly ReactionItem[] | undefined { return this._reactions }
  set reactions(next: readonly ReactionItem[] | undefined) { this._reactions = next; this.render() }

  get defaultReactions(): readonly ReactionItem[] | undefined { return this._defaultReactions }
  set defaultReactions(next: readonly ReactionItem[] | undefined) { this._defaultReactions = next; this.render() }

  get availableReactions(): readonly ReactionOption[] | undefined { return this._availableReactions }
  set availableReactions(next: readonly ReactionOption[] | undefined) { this._availableReactions = next; this.render() }

  get labels(): Partial<ReactionBarLabels> | undefined { return this._labels }
  set labels(next: Partial<ReactionBarLabels> | undefined) { this._labels = next; this.render() }

  get onToggle(): ReactionBarOptions['onToggle'] { return this._onToggle }
  set onToggle(fn: ReactionBarOptions['onToggle']) { this._onToggle = fn }

  get onAdd(): ReactionBarOptions['onAdd'] { return this._onAdd }
  set onAdd(fn: ReactionBarOptions['onAdd']) { this._onAdd = fn }

  get onReactionsChange(): ReactionBarOptions['onReactionsChange'] { return this._onReactionsChange }
  set onReactionsChange(fn: ReactionBarOptions['onReactionsChange']) { this._onReactionsChange = fn }

  connectedCallback() {
    if (!this.state) {
      this.state = new ReactionBarState(`um-reaction-bar-${++reactionBarId}`, this.readOptions())
      this.root.setAttribute('role', 'group')
      this.addButton.type = 'button'
      const plus = document.createElement('span')
      plus.setAttribute('aria-hidden', 'true')
      plus.textContent = '+'
      this.addButton.append(plus)
      this.picker.setAttribute('role', 'group')
      this.addWrapper.append(this.addButton, this.picker)
      this.append(this.root)
    }
    this.render()
    this.controller?.dispose()
    this.controller = new ReactionBarController(this.root, this.state, {
      handlers: () => this.readOptions(),
      render: () => this.render(),
    })
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.render())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.dispose()
    this.controller = undefined
  }

  attributeChangedCallback() {
    this.render()
  }

  private render() {
    if (!this.state) return
    this.state.sync(this.readOptions())
    const { view } = this.state
    const { root, addButton, picker } = this
    setAttr(root, 'aria-label', view.groupLabel)
    setData(root, 'size', view.size)
    setData(root, 'disabled', view.disabled ? '' : null)

    const chips = view.chips.map(chip => this.renderChip(chip))
    arrange(root, view.canAdd ? [...chips, this.addWrapper] : chips)
    for (const [id, node] of this.chips) if (!node.isConnected) this.chips.delete(id)

    setAttr(addButton, 'aria-label', view.addLabel)
    setAttr(addButton, 'aria-expanded', String(view.pickerOpen))
    setAttr(addButton, 'aria-controls', view.pickerId)
    addButton.disabled = view.disabled
    picker.id = view.pickerId
    setAttr(picker, 'aria-label', view.pickerLabel)
    picker.hidden = !view.pickerOpen
    arrange(picker, view.options.map(option => {
      let button = this.options.get(option.id)
      if (!button) {
        button = element('button', 'reaction-picker-option')
        button.type = 'button'
        button.dataset.reactionId = option.id
        this.options.set(option.id, button)
      }
      setText(button, option.emoji)
      setAttr(button, 'aria-label', option.label)
      setAttr(button, 'title', option.label)
      setAttr(button, 'aria-pressed', String(option.pressed))
      button.disabled = option.disabled
      return button
    }))
    this.controller?.update()
  }

  private renderChip(chip: ReactionChipView) {
    let wrapper = this.chips.get(chip.id)
    if (!wrapper) {
      wrapper = element('span', 'reaction-chip-wrapper')
      const button = element('button', 'reaction-chip')
      button.type = 'button'
      button.dataset.reactionId = chip.id
      const parts = [element('span', 'reaction-chip-emoji'), element('span', 'reaction-chip-count')]
      for (const part of parts) part.setAttribute('aria-hidden', 'true')
      button.append(...parts)
      wrapper.append(button)
      this.chips.set(chip.id, wrapper)
    }
    const button = wrapper.firstElementChild as HTMLButtonElement
    setAttr(button, 'aria-pressed', String(chip.pressed))
    setAttr(button, 'aria-label', chip.label)
    setAttr(button, 'aria-describedby', chip.people ? chip.tooltipId : null)
    button.disabled = chip.disabled
    setText(button.children[0] as HTMLElement, chip.emoji)
    setText(button.children[1] as HTMLElement, String(chip.count))

    let tooltip = wrapper.children[1] as HTMLElement | undefined
    if (!chip.people) {
      tooltip?.remove()
    } else {
      if (!tooltip) {
        tooltip = element('span', 'reaction-chip-tooltip')
        tooltip.id = chip.tooltipId
        tooltip.setAttribute('role', 'tooltip')
        wrapper.append(tooltip)
      }
      setText(tooltip, chip.people)
    }
    return wrapper
  }

  private parseJsonAttr<T>(name: string): T | undefined {
    const raw = this.getAttribute(name)
    if (!raw) return undefined
    try { return JSON.parse(raw) as T } catch { return undefined }
  }

  private readOptions(): ReactionBarOptions {
    const allowAddAttr = this.getAttribute('allow-add')
    return {
      reactions: this._reactions ?? this.parseJsonAttr<ReactionItem[]>('reactions'),
      defaultReactions: this._defaultReactions ?? this.parseJsonAttr<ReactionItem[]>('default-reactions'),
      availableReactions: this._availableReactions ?? this.parseJsonAttr<ReactionOption[]>('available-reactions'),
      allowAdd: allowAddAttr === null ? undefined : allowAddAttr !== 'false',
      disabled: this.hasAttribute('disabled') && this.getAttribute('disabled') !== 'false',
      size: (this.getAttribute('size') as Size | null) ?? undefined,
      locale: this.getAttribute('locale') ?? undefined,
      labels: this._labels,
      i18n: getElementI18n(this),
      onToggle: (item, next) => {
        this._onToggle?.(item, next)
        this.dispatchEvent(new CustomEvent('um-toggle', { detail: { item, reactions: next }, bubbles: true, composed: true }))
      },
      onAdd: (option, next) => {
        this._onAdd?.(option, next)
        this.dispatchEvent(new CustomEvent('um-add', { detail: { option, reactions: next }, bubbles: true, composed: true }))
      },
      onReactionsChange: next => {
        this._onReactionsChange?.(next)
        this.dispatchEvent(new CustomEvent('um-reactions-change', { detail: { reactions: next }, bubbles: true, composed: true }))
      },
    }
  }
}
