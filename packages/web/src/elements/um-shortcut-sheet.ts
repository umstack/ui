import { ShortcutSheetController } from '@umstack/core'
import type { OverlayQueue, ShortcutGroup, ShortcutSheetOptions } from '@umstack/core'
import '@umstack/core/css/modal'
import '@umstack/core/css/kbd'
import '@umstack/core/css/shortcut-sheet'

export type { ShortcutGroup, ShortcutItem, ShortcutSheetOptions } from '@umstack/core'

export class UmShortcutSheet extends HTMLElement {
  static observedAttributes = [
    'open', 'default-open', 'hotkey', 'searchable', 'label',
    'search-placeholder', 'empty-content', 'close-label', 'locale', 'queue', 'disable-animation',
  ]

  private root: HTMLDivElement | undefined
  private controller: ShortcutSheetController | undefined
  private groupData: readonly ShortcutGroup[] = []
  private customQueue: OverlayQueue | undefined

  get groups() { return this.groupData }
  set groups(value: readonly ShortcutGroup[]) { this.groupData = [...value]; this.controller?.sync() }
  get open() { return this.hasAttribute('open') }
  set open(value: boolean) { this.toggleAttribute('open', value) }
  get queue(): boolean | OverlayQueue { return this.customQueue ?? this.hasAttribute('queue') }
  set queue(value: boolean | OverlayQueue) {
    if (typeof value === 'boolean') { this.customQueue = undefined; this.toggleAttribute('queue', value) }
    else { this.customQueue = value; this.controller?.sync() }
  }

  connectedCallback() {
    if (!this.root) {
      this.root = document.createElement('div')
      this.append(this.root)
      this.controller = new ShortcutSheetController(this.root, () => this.options())
    }
    this.controller!.connect()
  }

  disconnectedCallback() { this.controller?.disconnect() }
  attributeChangedCallback() { this.controller?.sync() }

  private options(): ShortcutSheetOptions {
    const attr = (name: string) => this.getAttribute(name) ?? undefined
    const hotkeyAttr = attr('hotkey')
    return {
      groups: this.groupData,
      open: this.hasAttribute('open') ? this.getAttribute('open') !== 'false' : undefined,
      defaultOpen: this.hasAttribute('default-open'),
      hotkey: hotkeyAttr === 'false' ? false : hotkeyAttr,
      searchable: this.getAttribute('searchable') !== 'false',
      label: attr('label'),
      searchPlaceholder: attr('search-placeholder'),
      emptyContent: attr('empty-content'),
      closeLabel: attr('close-label'),
      locale: attr('locale'),
      queue: this.customQueue ?? (this.hasAttribute('queue') ? true : undefined),
      disableAnimation: this.hasAttribute('disable-animation'),
      onOpenChange: open => {
        this.dispatchEvent(new CustomEvent('um-open-change', { detail: { open }, bubbles: true, composed: true }))
      },
    }
  }
}
