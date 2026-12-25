import { CodeBlockController } from '@umstack/core'
import type { CodeBlockLabels, CodeBlockOptions } from '@umstack/core'
import { takeContent } from './text-content.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/code-block'

export type { CodeBlockLabels, CodeBlockOptions } from '@umstack/core'

/**
 * Syntax-highlighted code block with line numbers, marked lines, and safe text-node rendering.
 * Fires `um-copy` with `{ code }`.
 *
 * A page from a server can have the code as text inside the element, so that it is there without scripts.
 */
export class UmCodeBlock extends HTMLElement {
  static observedAttributes = [
    'code', 'language', 'title', 'label', 'aria-labelledby',
    'show-line-numbers', 'start-line', 'marked-lines', 'wrap-lines', 'hide-copy-button',
  ]

  private _code: string | undefined
  private _markedLines: readonly number[] | string | undefined
  private _labels: Partial<CodeBlockLabels> | undefined
  private stopI18n: (() => void) | undefined
  private root: HTMLElement | undefined
  private controller: CodeBlockController | undefined

  get code(): string { return this._code ?? this.getAttribute('code') ?? '' }
  set code(next: string) { this._code = next; this.patch() }

  get markedLines(): readonly number[] | string | undefined { return this._markedLines ?? this.getAttribute('marked-lines') ?? undefined }
  set markedLines(next: readonly number[] | string | undefined) { this._markedLines = next; this.patch() }

  get labels(): Partial<CodeBlockLabels> | undefined { return this._labels }
  set labels(next: Partial<CodeBlockLabels> | undefined) { this._labels = next; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['code', 'markedLines', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = takeContent(this, 'code', 'section', 'code-block')
      this.controller = new CodeBlockController(this.root, () => this.options())
    }
    this.patch()
    this.controller!.connect()
    this.stopI18n?.()
    this.stopI18n = observeElementI18n(this, () => this.controller?.sync())
  }

  disconnectedCallback() {
    this.stopI18n?.()
    this.stopI18n = undefined
    this.controller?.disconnect()
  }

  attributeChangedCallback(name: string, _prev: string | null, value: string | null) {
    if (name === 'code') this._code = value ?? ''
    if (name === 'marked-lines') this._markedLines = value ?? undefined
    this.patch()
  }

  private num(name: string): number | undefined {
    const raw = this.getAttribute(name)?.trim()
    if (!raw) return undefined
    const n = Number(raw)
    return Number.isNaN(n) ? undefined : n
  }

  private optBool(name: string): boolean | undefined {
    if (!this.hasAttribute(name)) return undefined
    return this.getAttribute(name)?.toLowerCase() !== 'false'
  }

  private options(): CodeBlockOptions {
    return {
      code: this.code,
      language: this.getAttribute('language') ?? undefined,
      title: this.getAttribute('title') ?? undefined,
      label: this.getAttribute('label') ?? undefined,
      showLineNumbers: this.optBool('show-line-numbers'),
      startLine: this.num('start-line'),
      markedLines: this.markedLines,
      wrapLines: this.hasAttribute('wrap-lines') && this.getAttribute('wrap-lines') !== 'false',
      hideCopyButton: this.hasAttribute('hide-copy-button') && this.getAttribute('hide-copy-button') !== 'false',
      labels: this._labels,
      i18n: getElementI18n(this),
      onCopy: code => { this.dispatchEvent(new CustomEvent('um-copy', { detail: { code }, bubbles: true, composed: true })) },
    }
  }

  private patch() {
    if (!this.root) return
    for (const [target, source] of [['aria-label', 'label'], ['aria-labelledby', 'aria-labelledby']] as const) {
      const value = this.getAttribute(source)
      if (value === null) this.root.removeAttribute(target)
      else this.root.setAttribute(target, value)
    }
    this.controller?.sync()
  }
}
