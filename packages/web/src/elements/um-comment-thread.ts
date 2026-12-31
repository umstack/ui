import { CommentThreadController } from '@umstack/core'
import type { CommentItem, CommentThreadLabels, CommentThreadOptions } from '@umstack/core'
import { getElementI18n, observeElementI18n } from './um-locale.js'
import '@umstack/core/css/comment-thread'

export type { CommentCounts, CommentItem, CommentReplyEvent, CommentResolveEvent, CommentThreadLabels, CommentThreadOptions } from '@umstack/core'

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try { return JSON.parse(raw) as T } catch { return fallback }
}

/** Threaded comments with replies and resolved state (`<um-comment-thread>`). Set `allow-delete` to offer `um-delete`. */
export class UmCommentThread extends HTMLElement {
  static observedAttributes = [
    'comments', 'label', 'aria-labelledby', 'resolved', 'default-resolved',
    'allow-comment-resolve', 'allow-new-comment', 'allow-delete', 'collapse-when-resolved', 'read-only', 'disabled',
  ]

  private _comments: readonly CommentItem[] = []
  private _resolved: boolean | undefined
  private _labels: Partial<CommentThreadLabels> | undefined
  private stopI18n: (() => void) | undefined
  private root: HTMLElement | undefined
  private controller: CommentThreadController | undefined

  get comments(): readonly CommentItem[] { return this._comments }
  set comments(value: readonly CommentItem[]) { this._comments = Array.isArray(value) ? value : []; this.patch() }
  get resolved(): boolean | undefined { return this._resolved }
  set resolved(value: boolean | undefined) { this._resolved = value; this.patch() }
  get labels(): Partial<CommentThreadLabels> | undefined { return this._labels }
  set labels(value: Partial<CommentThreadLabels> | undefined) { this._labels = value; this.patch() }

  connectedCallback() {
    if (!this.root) {
      for (const name of ['comments', 'resolved', 'labels'] as const) {
        const own = Object.getOwnPropertyDescriptor(this, name)
        if (!own) continue
        delete this[name]
        Object.assign(this, { [name]: own.value })
      }
      this.root = document.createElement('section')
      this.root.className = 'comment-thread'
      this.append(this.root)
      this.controller = new CommentThreadController(this.root, () => this.options())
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

  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    if (old === value) return
    if (name === 'comments') this._comments = parseJson<CommentItem[]>(value, [])
    else if (name === 'resolved') this._resolved = value === null ? undefined : value !== 'false'
    this.patch()
  }

  private boolAttr(name: string, fallback: boolean): boolean {
    if (!this.hasAttribute(name)) return fallback
    return this.getAttribute(name) !== 'false'
  }

  private options(): CommentThreadOptions {
    return {
      comments: this._comments,
      label: this.getAttribute('label') ?? undefined,
      resolved: this._resolved,
      defaultResolved: this.hasAttribute('default-resolved'),
      allowCommentResolve: this.hasAttribute('allow-comment-resolve'),
      allowNewComment: this.boolAttr('allow-new-comment', true),
      allowDelete: this.hasAttribute('allow-delete'),
      collapseWhenResolved: this.boolAttr('collapse-when-resolved', true),
      readOnly: this.hasAttribute('read-only'),
      disabled: this.hasAttribute('disabled'),
      labels: this._labels,
      i18n: getElementI18n(this),
      onReply: detail => this.emit('um-reply', detail),
      onResolveChange: detail => this.emit('um-resolve-change', detail),
      onDelete: commentId => this.emit('um-delete', { commentId }),
    }
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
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
