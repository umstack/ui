import '@umstack/core/css/reaction-bar'
import {
  ReactionBarController,
  type ReactionBarLabels,
  type ReactionBarOptions,
  type ReactionItem,
  type ReactionOption,
  type Size,
} from '@umstack/core'

export class UmReactionBar extends HTMLElement {
  static observedAttributes = ['reactions', 'default-reactions', 'available-reactions', 'allow-add', 'disabled', 'size', 'locale']

  private _reactions: readonly ReactionItem[] | undefined
  private _defaultReactions: readonly ReactionItem[] | undefined
  private _availableReactions: readonly ReactionOption[] | undefined
  private _labels: Partial<ReactionBarLabels> | undefined
  private _onToggle: ReactionBarOptions['onToggle']
  private _onAdd: ReactionBarOptions['onAdd']
  private _onReactionsChange: ReactionBarOptions['onReactionsChange']
  private root: HTMLDivElement | undefined
  private controller: ReactionBarController | undefined

  get reactions(): readonly ReactionItem[] | undefined { return this._reactions }
  set reactions(next: readonly ReactionItem[] | undefined) { this._reactions = next; this.controller?.sync() }

  get defaultReactions(): readonly ReactionItem[] | undefined { return this._defaultReactions }
  set defaultReactions(next: readonly ReactionItem[] | undefined) { this._defaultReactions = next; this.controller?.sync() }

  get availableReactions(): readonly ReactionOption[] | undefined { return this._availableReactions }
  set availableReactions(next: readonly ReactionOption[] | undefined) { this._availableReactions = next; this.controller?.sync() }

  get labels(): Partial<ReactionBarLabels> | undefined { return this._labels }
  set labels(next: Partial<ReactionBarLabels> | undefined) { this._labels = next; this.controller?.sync() }

  get onToggle(): ReactionBarOptions['onToggle'] { return this._onToggle }
  set onToggle(fn: ReactionBarOptions['onToggle']) { this._onToggle = fn }

  get onAdd(): ReactionBarOptions['onAdd'] { return this._onAdd }
  set onAdd(fn: ReactionBarOptions['onAdd']) { this._onAdd = fn }

  get onReactionsChange(): ReactionBarOptions['onReactionsChange'] { return this._onReactionsChange }
  set onReactionsChange(fn: ReactionBarOptions['onReactionsChange']) { this._onReactionsChange = fn }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.root.className = 'reaction-bar'
      this.append(this.root)
    }
    this.controller ??= new ReactionBarController(this.root, () => this.readOptions())
    this.controller.connect()
  }

  disconnectedCallback() {
    this.controller?.disconnect()
  }

  attributeChangedCallback() {
    if (this.isConnected) this.controller?.sync()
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
