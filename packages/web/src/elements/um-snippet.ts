import '@umstack/core/css/snippet'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import { createSvgIcon } from '@umstack/core'

export class UmSnippet extends HTMLElement {
  static observedAttributes = [
    'variant', 'color', 'size', 'radius', 'symbol', 'hide-copy-button',
  ]

  private _el: HTMLDivElement | null = null
  private _symbolEl: HTMLSpanElement | null = null
  private _contentEl: HTMLSpanElement | null = null
  private _copyBtn: HTMLButtonElement | null = null
  private _resetTimer: ReturnType<typeof setTimeout> | undefined
  private _i18nUnsub: (() => void) | undefined

  connectedCallback() {
    // A moved element keeps its rendered snippet; rebuilding would treat that
    // snippet as generated markup and drop the authored content.
    this._i18nUnsub?.()
    this._i18nUnsub = observeElementI18n(this, () => this._patch())
    if (this._el && this._el.parentNode === this) {
      this._patch()
      return
    }
    this._buildDom()
  }

  disconnectedCallback() {
    this._i18nUnsub?.()
    this._i18nUnsub = undefined
    clearTimeout(this._resetTimer)
    this._resetTimer = undefined
    if (this._copyBtn) delete this._copyBtn.dataset.copied
  }

  attributeChangedCallback() {
    if (!this.isConnected || !this._el) return
    this._patch()
  }

  private _buildDom() {
    const el = document.createElement('div')
    el.className = 'snippet'

    // Symbol
    const symbolEl = document.createElement('span')
    symbolEl.className = 'snippet-symbol'
    symbolEl.setAttribute('aria-hidden', 'true')
    this._symbolEl = symbolEl

    // Pre + content
    const pre = document.createElement('pre')
    pre.className = 'snippet-pre'
    const contentEl = document.createElement('span')
    contentEl.className = 'snippet-content'
    const childNodes = Array.from(this.childNodes).filter(
      (n) => !(n instanceof HTMLElement && n.classList.contains('snippet'))
    )
    for (const child of childNodes) {
      contentEl.appendChild(child)
    }
    this._contentEl = contentEl
    pre.appendChild(contentEl)

    // Copy button
    const copyBtn = document.createElement('button')
    copyBtn.type = 'button'
    copyBtn.className = 'snippet-copy'
    const copyIconWrap = document.createElement('span')
    copyIconWrap.className = 'snippet-copy-icon'
    copyIconWrap.setAttribute('aria-hidden', 'true')
    copyIconWrap.append(createSvgIcon({
      width: '1em',
      height: '1em',
      viewBox: '0 0 24 24',
      children: [
        { tag: 'rect', attrs: { x: '9', y: '9', width: '13', height: '13', rx: '2', ry: '2' } },
        { tag: 'path', attrs: { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' } },
      ],
    }))
    const checkIconWrap = document.createElement('span')
    checkIconWrap.className = 'snippet-check-icon'
    checkIconWrap.setAttribute('aria-hidden', 'true')
    checkIconWrap.append(createSvgIcon({
      width: '1em',
      height: '1em',
      viewBox: '0 0 24 24',
      children: [{ tag: 'polyline', attrs: { points: '20 6 9 17 4 12' } }],
    }))
    copyBtn.append(copyIconWrap, checkIconWrap)
    copyBtn.addEventListener('click', async () => {
      const text = this._contentEl?.textContent ?? ''
      if (!navigator.clipboard?.writeText) return
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        // Clipboard access can be denied by the browser. Keep the copy control usable.
        return
      }
      if (!this.isConnected) return
      clearTimeout(this._resetTimer)
      copyBtn.dataset.copied = 'true'
      this._resetTimer = setTimeout(() => {
        delete copyBtn.dataset.copied
        this._resetTimer = undefined
      }, 2000)
    })
    this._copyBtn = copyBtn

    el.appendChild(symbolEl)
    el.appendChild(pre)
    el.appendChild(copyBtn)

    this._el = el
    this.replaceChildren(el)
    this._patch()
  }

  private _patch() {
    const el = this._el!
    const symbolEl = this._symbolEl!
    const copyBtn = this._copyBtn!

    const variant = this.getAttribute('variant')
    const color = this.getAttribute('color')
    const size = this.getAttribute('size')
    const radius = this.getAttribute('radius')
    const symbol = this.getAttribute('symbol')
    const hideCopyButton = this.hasAttribute('hide-copy-button')

    if (variant) { el.dataset.variant = variant } else { delete el.dataset.variant }
    if (color) { el.dataset.color = color } else { delete el.dataset.color }
    if (size) { el.dataset.size = size } else { delete el.dataset.size }
    if (radius) { el.dataset.radius = radius } else { delete el.dataset.radius }

    // Symbol
    const symbolText = symbol ?? '$'
    if (symbolText !== '') {
      symbolEl.textContent = symbolText
      if (!symbolEl.parentElement) {
        el.insertBefore(symbolEl, el.firstChild)
      }
    } else {
      symbolEl.remove()
    }

    // Copy button
    copyBtn.setAttribute('aria-label', getElementI18n(this).t('snippet.copy', 'Copy to clipboard'))
    if (hideCopyButton) {
      copyBtn.remove()
    } else if (!copyBtn.parentElement) {
      el.appendChild(copyBtn)
    }
  }
}
