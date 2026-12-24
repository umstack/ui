import '@umstack/core/css/kbd'
import type { KbdKey } from '@umstack/core'

const symbols: Record<KbdKey, string> = {
  command: '\u2318',
  shift: '\u21E7',
  ctrl: '\u2303',
  option: '\u2325',
  enter: '\u21B5',
  delete: '\u232B',
  escape: '\u238B',
  tab: '\u21E5',
  capslock: '\u21EA',
  up: '\u2191',
  right: '\u2192',
  down: '\u2193',
  left: '\u2190',
  pageup: '\u21DE',
  pagedown: '\u21DF',
  home: '\u2196',
  end: '\u2198',
  help: '?',
  space: '\u2423',
}

const labels: Record<KbdKey, string> = {
  command: 'Command',
  shift: 'Shift',
  ctrl: 'Control',
  option: 'Option',
  enter: 'Enter',
  delete: 'Delete',
  escape: 'Escape',
  tab: 'Tab',
  capslock: 'Caps Lock',
  up: 'Up',
  right: 'Right',
  down: 'Down',
  left: 'Left',
  pageup: 'Page Up',
  pagedown: 'Page Down',
  home: 'Home',
  end: 'End',
  help: 'Help',
  space: 'Space',
}

export class UmKbd extends HTMLElement {
  static observedAttributes = ['size', 'keys']

  private _el: HTMLElement | null = null
  private _contentSpan: HTMLSpanElement | null = null
  private _abbrs: HTMLElement[] = []
  private _lastKeys: string | null | undefined = undefined

  connectedCallback() {
    if (!this._el) this._buildDom()
    this._patch()
  }

  attributeChangedCallback(_name: string, oldValue: string | null, newValue: string | null) {
    if (oldValue === newValue || !this.isConnected || !this._el) return
    this._patch()
  }

  private _buildDom() {
    const el = document.createElement('kbd')
    el.className = 'kbd'

    const contentNodes = Array.from(this.childNodes).filter(
      (n) => !(n instanceof HTMLElement && n.tagName.toLowerCase() === 'kbd' && n.classList.contains('kbd')),
    )
    if (contentNodes.length > 0) {
      const span = document.createElement('span')
      for (const child of contentNodes) span.appendChild(child)
      el.appendChild(span)
      this._contentSpan = span
    }

    this._el = el
    this.replaceChildren(el)
  }

  private _patch() {
    const el = this._el!

    const size = this.getAttribute('size')
    if (size) {
      if (el.dataset.size !== size) el.dataset.size = size
    } else if ('size' in el.dataset) {
      delete el.dataset.size
    }

    const keysAttr = this.getAttribute('keys')
    if (keysAttr !== this._lastKeys) {
      this._lastKeys = keysAttr
      const validKeys: KbdKey[] = []
      if (keysAttr) {
        for (const raw of keysAttr.split(',')) {
          const key = raw.trim() as KbdKey
          if (symbols[key]) validKeys.push(key)
        }
      }
      const before = this._contentSpan?.parentNode === el ? this._contentSpan : null
      for (let i = 0; i < validKeys.length; i++) {
        const key = validKeys[i]!
        let abbr = this._abbrs[i]
        if (!abbr) {
          abbr = document.createElement('abbr')
          abbr.className = 'kbd-abbr'
          this._abbrs.push(abbr)
        }
        abbr.title = labels[key]
        abbr.textContent = symbols[key]
        if (abbr.parentNode !== el) el.insertBefore(abbr, before)
      }
      while (this._abbrs.length > validKeys.length) {
        this._abbrs.pop()!.remove()
      }
    }
  }
}
