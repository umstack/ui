import '@umstack/core/css/kbd'
import { kbdKeyLabel, type KbdKey } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'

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

export class UmKbd extends HTMLElement {
  static observedAttributes = ['size', 'keys']

  private _el: HTMLElement | null = null
  private _contentSpan: HTMLSpanElement | null = null
  private _abbrs: HTMLElement[] = []
  private _lastKeys: string | null | undefined = undefined
  private _lastLocale: string | undefined = undefined
  private _i18nUnsub: (() => void) | undefined

  connectedCallback() {
    if (!this._el) this._buildDom()
    this._i18nUnsub?.()
    this._i18nUnsub = observeElementI18n(this, () => this._patch())
    this._patch()
  }

  disconnectedCallback() {
    this._i18nUnsub?.()
    this._i18nUnsub = undefined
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
    const i18n = getElementI18n(this)
    if (keysAttr !== this._lastKeys || i18n.locale !== this._lastLocale) {
      this._lastKeys = keysAttr
      this._lastLocale = i18n.locale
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
        abbr.title = kbdKeyLabel(key, i18n)
        abbr.textContent = symbols[key]
        if (abbr.parentNode !== el) el.insertBefore(abbr, before)
      }
      while (this._abbrs.length > validKeys.length) {
        this._abbrs.pop()!.remove()
      }
    }
  }
}
