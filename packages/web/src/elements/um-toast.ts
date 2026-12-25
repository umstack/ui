import '@umstack/core/css/toast'
import { bindToastTimer, createToastQueue as createCoreToastQueue, restoreToastFocus, ToastTimer } from '@umstack/core'
import type {
  SemanticColor,
  ToastPlacement,
  ToastPromiseOptions,
  ToastPromiseValue,
  ToastQueue,
  ToastQueueItem,
  ToastQueueItemOptions,
  ToastQueueOptions,
  ToastQueueSnapshot,
  ToastVariant,
} from '@umstack/core'
import { createXIcon } from '../icons.js'
import { getElementI18n, observeElementI18n } from './um-locale.js'

export type {
  ToastQueue,
  ToastQueueOptions,
  ToastQueueItem,
  ToastQueueItemOptions,
  ToastQueueSnapshot,
  ToastPromiseValue,
  ToastPromiseOptions,
}

export type UmToastContent = string | Node

export function createToastQueue<TContent = UmToastContent>(
  options?: ToastQueueOptions,
): ToastQueue<TContent> {
  return createCoreToastQueue<TContent>(options)
}

export const defaultToastQueue = createToastQueue<UmToastContent>()

export interface UmToastOptions {
  title?: string
  description?: string
  color?: SemanticColor
  variant?: ToastVariant
  closeable?: boolean
  /** Milliseconds; zero keeps the toast until explicitly dismissed. */
  duration?: number
}

export class UmToastRegion extends HTMLElement {
  static observedAttributes = ['placement', 'label']
  private _wrapper: HTMLDivElement | undefined
  private _observer: MutationObserver | undefined
  private _stopI18n: (() => void) | undefined

  connectedCallback() {
    this._ensureWrapper()
    this._adoptContent()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => this._patch())
    this._patch()
    if (!this._wrapper!.matches(':popover-open')) this._wrapper!.showPopover()
    this._observer?.disconnect()
    this._observer = new MutationObserver(() => this._adoptContent())
    this._observer.observe(this, { childList: true })
  }
  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._observer?.disconnect()
  }
  attributeChangedCallback() { this._patch() }

  addToast(options: UmToastOptions): UmToast {
    this._ensureWrapper()
    const toast = document.createElement('um-toast') as UmToast
    for (const key of ['title', 'description', 'color', 'variant', 'duration'] as const) {
      const value = options[key]
      if (value !== undefined) toast.setAttribute(key, String(value))
    }
    toast.toggleAttribute('closeable', options.closeable !== false)
    this._wrapper!.append(toast)
    return toast
  }

  private _ensureWrapper() {
    if (this._wrapper) return
    this._wrapper = document.createElement('div')
    this._wrapper.className = 'toast-region'
    this._wrapper.popover = 'manual'
    this._wrapper.setAttribute('role', 'region')
    this._wrapper.setAttribute('aria-live', 'polite')
    this._wrapper.append(...this.childNodes)
    this.replaceChildren(this._wrapper)
    this._patch()
  }
  private _adoptContent() {
    this._wrapper!.append(...[...this.childNodes].filter(node => node !== this._wrapper))
  }
  private _patch() {
    if (!this._wrapper) return
    const i18n = getElementI18n(this)
    this._wrapper.dataset.placement = (this.getAttribute('placement') ?? 'bottom-right') as ToastPlacement
    this._wrapper.setAttribute('aria-label', this.getAttribute('label') || i18n.t('toast.notifications', 'Notifications'))
    if (i18n.hasProvider) this._wrapper.dir = i18n.direction
    else this._wrapper.removeAttribute('dir')
  }
}

export class UmToast extends HTMLElement {
  static observedAttributes = ['color', 'variant', 'title', 'description', 'closeable', 'duration', 'exiting']
  private _timer = new ToastTimer(() => this.dismiss('timeout'))
  private _cleanup: (() => void) | undefined
  private _duration: number | undefined
  private _el: HTMLDivElement | undefined
  private _title: HTMLDivElement | undefined
  private _description: HTMLDivElement | undefined
  private _close: HTMLButtonElement | undefined
  private _previousFocus: HTMLElement | undefined
  private _stopI18n: (() => void) | undefined

  connectedCallback() {
    if (!this._el) this._build()
    this._cleanup?.()
    this._cleanup = bindToastTimer(this._el!, this._timer)
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => { if (this._el) this._patch() })
    this._patch()
    this._resetProgress()
  }
  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._cleanup?.()
    this._cleanup = undefined
  }
  attributeChangedCallback() { if (this._el) this._patch() }

  /** Dispatch a cancelable request; an uncanceled request removes this toast. */
  dismiss(reason: 'close' | 'timeout' = 'close') {
    this._timer.stop()
    const restoreFocus = this.contains(document.activeElement)
    const event = new CustomEvent('um-dismiss', { detail: { reason }, bubbles: true, composed: true, cancelable: true })
    if (!this.dispatchEvent(event)) return
    const next = this.parentElement?.querySelector<HTMLButtonElement>('um-toast:not(:focus-within) .toast-close')
    this.remove()
    if (restoreFocus) {
      if (next?.isConnected) next.focus()
      else if (this._previousFocus?.isConnected) this._previousFocus.focus()
    }
  }

  private _build() {
    this._el = document.createElement('div')
    this._el.className = 'toast'
    this._el.setAttribute('role', 'alert')
    const body = document.createElement('div')
    body.className = 'toast-body'
    this._title = document.createElement('div')
    this._title.className = 'toast-title'
    this._description = document.createElement('div')
    this._description.className = 'toast-description'
    body.append(this._title, this._description)
    this._el.append(body)
    this._el.addEventListener('focusin', event => {
      if (event.relatedTarget instanceof HTMLElement && !this.contains(event.relatedTarget)) this._previousFocus = event.relatedTarget
    })
    this.replaceChildren(this._el)
  }
  private _patch() {
    const el = this._el!
    for (const key of ['color', 'variant']) {
      const value = this.getAttribute(key)
      if (value) el.setAttribute(`data-${key}`, value)
      else el.removeAttribute(`data-${key}`)
    }
    if (this.hasAttribute('exiting')) el.dataset.exiting = 'true'
    else delete el.dataset.exiting
    this._title!.textContent = this.getAttribute('title') ?? ''
    this._title!.hidden = !this._title!.textContent
    this._description!.textContent = this.getAttribute('description') ?? ''
    this._description!.hidden = !this._description!.textContent
    if (this.hasAttribute('closeable')) {
      if (!this._close) {
        this._close = document.createElement('button')
        this._close.type = 'button'
        this._close.className = 'toast-close'
        const icon = createXIcon()
        icon.setAttribute('width', '1em')
        icon.setAttribute('height', '1em')
        icon.setAttribute('aria-hidden', 'true')
        this._close.append(icon)
        this._close.addEventListener('click', () => this.dismiss())
      }
      this._close.setAttribute('aria-label', getElementI18n(this).t('toast.dismiss', 'Dismiss'))
      if (this._close.parentNode !== el) el.append(this._close)
    } else this._close?.remove()
    const value = Number(this.getAttribute('duration') ?? 5000)
    const duration = Number.isFinite(value) && value > 0 ? value : 0
    if (this._duration !== duration) {
      this._duration = duration
      this._timer.start(duration)
      this._resetProgress()
    }
  }
  private _resetProgress() {
    this._el!.querySelector('.toast-progress')?.remove()
    if (!this._duration || this._timer.remainingTime <= 0) return
    const progress = document.createElement('div')
    progress.className = 'toast-progress'
    progress.setAttribute('aria-hidden', 'true')
    progress.style.setProperty('--toast-duration', `${this._duration}ms`)
    progress.style.setProperty('--toast-delay', `${this._timer.remainingTime - this._duration}ms`)
    this._el!.append(progress)
  }
}

interface ToasterEntry {
  id: string
  el: HTMLDivElement
  body: HTMLDivElement
  title: HTMLDivElement
  description: HTMLDivElement
  icon: HTMLSpanElement | undefined
  action: HTMLDivElement | undefined
  close: HTMLButtonElement | undefined
  timer: ToastTimer
  unbind: (() => void) | undefined
  duration: number | undefined
  timerRevision: number | undefined
}

function setToastContent(container: HTMLElement, value: UmToastContent | undefined): boolean {
  if (value === undefined || value === null || value === '') {
    container.textContent = ''
    return false
  }
  if (value instanceof Node) {
    if (container.childNodes.length !== 1 || container.firstChild !== value) {
      container.replaceChildren(value)
    }
    return true
  }
  const text = String(value)
  if (container.childNodes.length !== 1 || container.firstChild?.nodeType !== Node.TEXT_NODE || container.firstChild.nodeValue !== text) {
    container.textContent = text
  }
  return true
}

export class UmToaster extends HTMLElement {
  static observedAttributes = ['placement', 'label']

  private _queue: ToastQueue<UmToastContent> | undefined
  private _wrapper: HTMLDivElement | undefined
  private _unsubscribe: (() => void) | undefined
  private _stopI18n: (() => void) | undefined
  private _focusController: AbortController | undefined
  private _entries = new Map<string, ToasterEntry>()
  private _previousFocus: HTMLElement | null = null
  private _focusedToast: { id: string; index: number } | null = null
  private _pendingFocus: { index: number } | null = null
  private _visibleIds: string[] = []

  get queue(): ToastQueue<UmToastContent> {
    return this._queue ?? defaultToastQueue
  }

  set queue(next: ToastQueue<UmToastContent> | null | undefined) {
    const resolved = next ?? undefined
    if (this._queue === resolved) return
    this._queue = resolved
    this._unsubscribe?.()
    this._unsubscribe = undefined
    this._clearEntries()
    this._focusedToast = null
    this._pendingFocus = null
    this._visibleIds = []
    if (!this.isConnected) return
    this._subscribe()
    this._sync()
  }

  connectedCallback() {
    this._ensureWrapper()
    this._stopI18n?.()
    this._stopI18n = observeElementI18n(this, () => {
      this._patchRegion()
      this._sync()
    })
    this._patchRegion()
    if (typeof this._wrapper!.showPopover === 'function' && !this._wrapper!.matches(':popover-open')) {
      this._wrapper!.showPopover()
    }
    this._bindFocus()
    this._subscribe()
    this._sync()
  }

  disconnectedCallback() {
    this._stopI18n?.()
    this._stopI18n = undefined
    this._unsubscribe?.()
    this._unsubscribe = undefined
    this._focusController?.abort()
    this._focusController = undefined
    for (const entry of this._entries.values()) {
      entry.unbind?.()
      entry.unbind = undefined
    }
    if (this._wrapper && typeof this._wrapper.hidePopover === 'function' && this._wrapper.matches(':popover-open')) {
      this._wrapper.hidePopover()
    }
  }

  attributeChangedCallback() {
    this._patchRegion()
  }

  private _ensureWrapper() {
    if (this._wrapper) return
    const wrapper = document.createElement('div')
    wrapper.className = 'toast-region'
    wrapper.popover = 'manual'
    wrapper.setAttribute('role', 'region')
    wrapper.setAttribute('aria-live', 'polite')
    this._wrapper = wrapper
    this.replaceChildren(wrapper)
  }

  private _patchRegion() {
    if (!this._wrapper) return
    const i18n = getElementI18n(this)
    this._wrapper.dataset.placement = (this.getAttribute('placement') || 'bottom-right') as ToastPlacement
    this._wrapper.setAttribute('aria-label', this.getAttribute('label') || i18n.t('toast.notifications', 'Notifications'))
    if (i18n.hasProvider) this._wrapper.dir = i18n.direction
    else this._wrapper.removeAttribute('dir')
  }

  private _bindFocus() {
    const region = this._wrapper!
    this._focusController?.abort()
    this._focusController = new AbortController()
    const { signal } = this._focusController

    region.addEventListener('focusin', (event: FocusEvent) => {
      if (event.relatedTarget instanceof HTMLElement && !region.contains(event.relatedTarget)) {
        this._previousFocus = event.relatedTarget
      }
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-toast-id]') : null
      const id = target?.dataset.toastId
      if (id) {
        const index = this._visibleIds.indexOf(id)
        this._focusedToast = { id, index: Math.max(0, index) }
      }
    }, { signal })

    region.addEventListener('focusout', (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && !region.contains(event.relatedTarget)) {
        this._focusedToast = null
      }
    }, { signal })
  }

  private _subscribe() {
    this._unsubscribe?.()
    this._unsubscribe = this.queue.subscribe(() => {
      if (this.isConnected) this._sync()
    })
  }

  private _clearEntries() {
    for (const entry of this._entries.values()) {
      entry.unbind?.()
      entry.unbind = undefined
      entry.timer.stop()
      entry.el.remove()
    }
    this._entries.clear()
  }

  private _dismiss(id: string) {
    const index = this._visibleIds.indexOf(id)
    const entry = this._entries.get(id)
    if (entry?.el.contains(document.activeElement)) {
      this._pendingFocus = { index: Math.max(0, index) }
    }
    entry?.timer.stop()
    this.queue.dismiss(id)
  }

  private _createEntry(item: ToastQueueItem<UmToastContent>): ToasterEntry {
    const el = document.createElement('div')
    el.className = 'toast'
    el.setAttribute('role', 'alert')
    el.dataset.toastId = item.id

    const body = document.createElement('div')
    body.className = 'toast-body'
    const title = document.createElement('div')
    title.className = 'toast-title'
    const description = document.createElement('div')
    description.className = 'toast-description'
    body.append(title, description)
    el.append(body)

    const entry: ToasterEntry = {
      id: item.id,
      el,
      body,
      title,
      description,
      icon: undefined,
      action: undefined,
      close: undefined,
      timer: new ToastTimer(() => this._dismiss(item.id)),
      unbind: undefined,
      duration: undefined,
      timerRevision: undefined,
    }
    return entry
  }

  private _patchEntry(entry: ToasterEntry, item: ToastQueueItem<UmToastContent>) {
    const { el, body, title, description } = entry

    if (item.color) el.dataset.color = item.color
    else delete el.dataset.color
    if (item.variant) el.dataset.variant = item.variant
    else delete el.dataset.variant

    if (item.icon !== undefined && item.icon !== '') {
      if (!entry.icon) {
        entry.icon = document.createElement('span')
        entry.icon.className = 'toast-icon'
        entry.icon.setAttribute('aria-hidden', 'true')
      }
      setToastContent(entry.icon, item.icon)
      if (entry.icon.parentNode !== el) el.insertBefore(entry.icon, body)
    } else if (entry.icon) {
      entry.icon.remove()
      entry.icon = undefined
    }

    title.hidden = !setToastContent(title, item.title)
    description.hidden = !setToastContent(description, item.description)

    if (item.action !== undefined && item.action !== '') {
      if (!entry.action) {
        entry.action = document.createElement('div')
        entry.action.className = 'toast-action'
      }
      setToastContent(entry.action, item.action)
      if (entry.action.parentNode !== el) {
        el.insertBefore(entry.action, entry.close ?? el.querySelector('.toast-progress'))
      }
    } else if (entry.action) {
      entry.action.remove()
      entry.action = undefined
    }

    if (item.closeable) {
      if (!entry.close) {
        const close = document.createElement('button')
        close.type = 'button'
        close.className = 'toast-close'
        const icon = createXIcon()
        icon.setAttribute('width', '1em')
        icon.setAttribute('height', '1em')
        icon.setAttribute('aria-hidden', 'true')
        close.append(icon)
        close.addEventListener('click', () => this._dismiss(entry.id))
        entry.close = close
      }
      entry.close.setAttribute('aria-label', getElementI18n(this).t('toast.dismiss', 'Dismiss'))
      if (entry.close.parentNode !== el) {
        el.insertBefore(entry.close, el.querySelector('.toast-progress'))
      }
    } else if (entry.close) {
      entry.close.remove()
      entry.close = undefined
    }

    const wasUnbound = !entry.unbind
    if (wasUnbound) {
      entry.unbind = bindToastTimer(el, entry.timer)
    }

    const duration = Number.isFinite(item.duration) && item.duration > 0 ? item.duration : 0
    if (entry.duration !== duration || entry.timerRevision !== item.timerRevision) {
      entry.duration = duration
      entry.timerRevision = item.timerRevision
      entry.timer.start(duration)
      this._resetEntryProgress(entry)
    } else if (wasUnbound) {
      this._resetEntryProgress(entry)
    }
  }

  private _resetEntryProgress(entry: ToasterEntry) {
    entry.el.querySelector('.toast-progress')?.remove()
    if (!entry.duration || entry.timer.remainingTime <= 0) return
    const progress = document.createElement('div')
    progress.className = 'toast-progress'
    progress.setAttribute('aria-hidden', 'true')
    progress.style.setProperty('--toast-duration', `${entry.duration}ms`)
    progress.style.setProperty('--toast-delay', `${entry.timer.remainingTime - entry.duration}ms`)
    entry.el.append(progress)
  }

  private _sync() {
    const wrapper = this._wrapper
    if (!wrapper) return

    const visible = this.queue.getSnapshot().visible
    const nextIds = new Set(visible.map((item) => item.id))
    const focused = this._focusedToast
    const focusedRemoved = focused !== null && !nextIds.has(focused.id)
    const pending = this._pendingFocus

    for (const [id, entry] of this._entries) {
      if (!nextIds.has(id)) {
        entry.unbind?.()
        entry.unbind = undefined
        entry.timer.stop()
        entry.el.remove()
        this._entries.delete(id)
      }
    }

    for (let index = 0; index < visible.length; index++) {
      const item = visible[index]!
      let entry = this._entries.get(item.id)
      if (!entry) {
        entry = this._createEntry(item)
        this._entries.set(item.id, entry)
      }
      this._patchEntry(entry, item)
      const currentAtIndex = wrapper.children[index]
      if (currentAtIndex !== entry.el) {
        wrapper.insertBefore(entry.el, currentAtIndex ?? null)
      }
    }

    this._visibleIds = visible.map((item) => item.id)

    if (pending || focusedRemoved) {
      const targetIndex = pending ? pending.index : focused!.index
      this._pendingFocus = null
      this._focusedToast = null

      restoreToastFocus(wrapper, targetIndex, this._previousFocus)
    }
  }
}
