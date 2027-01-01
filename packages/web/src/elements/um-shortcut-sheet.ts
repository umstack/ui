import { ShortcutSheetController } from '@umstack/core'
import type { OverlayQueue, ShortcutGroup, ShortcutSheetOptions } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/modal'
import '@umstack/core/css/kbd'
import '@umstack/core/css/shortcut-sheet'

export type { ShortcutGroup, ShortcutItem, ShortcutSheetOptions } from '@umstack/core'

export class UmShortcutSheet extends HTMLElement {
  static observedAttributes = [
    'open', 'hotkey', 'searchable', 'label',
    'search-placeholder', 'empty-content', 'close-label', 'locale', 'queue', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private controller: ShortcutSheetController | undefined
  private groupData: readonly ShortcutGroup[] = []
  private customQueue: OverlayQueue | undefined
  private stopI18n: (() => void) | undefined
  private resultsFormatter: ShortcutSheetOptions['formatResults']

  get groups() { return this.groupData }
  set groups(value: readonly ShortcutGroup[]) { this.groupData = [...value]; this.controller?.sync() }
  get open() { return this.hasAttribute('open') }
  set open(value: boolean) { this.toggleAttribute('open', value) }
  get queue(): boolean | OverlayQueue { return this.customQueue ?? this.hasAttribute('queue') }
  set queue(value: boolean | OverlayQueue) {
    if (typeof value === 'boolean') { this.customQueue = undefined; this.toggleAttribute('queue', value) }
    else { this.customQueue = value; this.controller?.sync() }
  }
  get formatResults() { return this.resultsFormatter }
  set formatResults(fn: ShortcutSheetOptions['formatResults']) { this.resultsFormatter = fn; this.controller?.sync() }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.append(this.root)
      if (this.hasAttribute('default-open')) this.open = true
      this.controller = new ShortcutSheetController(this.root, () => this.options())
    }
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }
  connectedMoveCallback() {
    // A state-preserving move keeps the open parts and focus.
  }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): ShortcutSheetOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const hotkeyAttr = attr('hotkey')
    return {
      i18n: getElementI18n(this),
      groups: this.groupData,
      open: this.open,
      hotkey: hotkeyAttr === 'false' ? false : hotkeyAttr,
      searchable: this.getAttribute('searchable') !== 'false',
      label: attr('label'),
      searchPlaceholder: attr('search-placeholder'),
      emptyContent: attr('empty-content'),
      closeLabel: attr('close-label'),
      locale: attr('locale'),
      queue: this.customQueue ?? (this.hasAttribute('queue') ? true : undefined),
      formatResults: this.resultsFormatter,
      disableAnimation: this.hasAttribute('disable-animation'),
      onOpenChange: open => {
        const accepted = this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open }, bubbles: true, composed: true, cancelable: true }))
        if (accepted) this.open = open
      },
    }
  }
}
