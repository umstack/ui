import type { I18nContextValue } from './i18n/context.js'
import { englishI18n } from './i18n/labels.js'

export interface UnsavedChangesOptions {
  /** Initial dirty state. Defaults to `false`. */
  dirty?: boolean
  /** Prompt shown by in-app navigation guards (browsers ignore custom `beforeunload` text). */
  message?: string
  /** Custom confirmation handler for in-app navigation. Defaults to `window.confirm`. */
  confirm?: (message: string) => boolean | Promise<boolean>
  /**
   * Ask before same-origin `<a>` links while dirty. A confirmed click is repeated, so a client-side
   * router still handles it. Defaults to `false`.
   */
  interceptLinks?: boolean
  /** Injectable window for tests or iframe hosts. Defaults to global `window`. */
  target?: Pick<Window, 'addEventListener' | 'removeEventListener' | 'confirm' | 'location'> | null
  /** Optional hook called whenever a leave attempt is blocked. */
  onBlocked?: (reason: 'beforeunload' | 'navigation', destination?: string) => void
  /** Texts of the page's locale provider. The text options win over it. */
  i18n?: I18nContextValue
}

export interface UnsavedChangesSnapshot {
  readonly dirty: boolean
  readonly promptActive: boolean
}

/** Browsers fire `beforeunload` in a later task than the call that navigates. */
const CONFIRMED_UNLOAD_MS = 1000

function resolveWindow(
  target: UnsavedChangesOptions['target'],
): Pick<Window, 'addEventListener' | 'removeEventListener' | 'confirm' | 'location'> | null {
  if (target !== undefined) return target
  return typeof window !== 'undefined' ? window : null
}

function findAnchor(target: EventTarget | null): HTMLAnchorElement | null {
  if (typeof Element === 'undefined' || !(target instanceof Element)) return null
  const anchor = target.closest('a[href]')
  return anchor && anchor.tagName === 'A' ? (anchor as HTMLAnchorElement) : null
}

/** True for links that leave the current page but stay in this site; `beforeunload` covers the rest. */
function leavesCurrentPage(anchor: HTMLAnchorElement): boolean {
  const current = anchor.ownerDocument.location
  if (!/^https?:$/.test(anchor.protocol) || anchor.origin !== current.origin) return false
  const samePage = anchor.pathname === current.pathname && anchor.search === current.search
  return !(samePage && anchor.href.includes('#'))
}

/**
 * Guards against losing unsaved form edits on browser page close (`beforeunload`)
 * and in-app navigation (`confirmLeave`, `guardNavigation`, and optional link interception).
 */
export class UnsavedChangesController {
  private dirty: boolean
  private promptActive = false
  private customMessage: string | undefined
  private i18n: I18nContextValue | undefined
  private readonly customConfirm: UnsavedChangesOptions['confirm']
  private readonly interceptLinks: boolean
  private readonly host: Pick<Window, 'addEventListener' | 'removeEventListener' | 'confirm' | 'location'> | null
  private readonly onBlocked: UnsavedChangesOptions['onBlocked']
  private readonly listeners = new Set<() => void>()
  private snapshot: UnsavedChangesSnapshot
  private beforeUnloadBound = false
  private clickBound = false
  private confirmedUnload: ReturnType<typeof setTimeout> | undefined
  private repeatingClick = false
  private disposed = false

  constructor(options: UnsavedChangesOptions = {}) {
    this.dirty = Boolean(options.dirty)
    this.customMessage = options.message
    this.i18n = options.i18n
    this.customConfirm = options.confirm
    this.interceptLinks = Boolean(options.interceptLinks)
    this.host = resolveWindow(options.target)
    this.onBlocked = options.onBlocked
    this.snapshot = { dirty: this.dirty, promptActive: false }
    this.syncListeners()
  }

  private readonly handleBeforeUnload = (event: BeforeUnloadEvent): void => {
    if (this.disposed || !this.dirty || this.confirmedUnload !== undefined) return
    event.preventDefault()
    event.returnValue = ''
    this.onBlocked?.('beforeunload')
  }

  private readonly handleClick = (event: Event): void => {
    if (this.disposed || !this.dirty || this.repeatingClick) return
    const mouse = event as MouseEvent
    if (mouse.defaultPrevented || mouse.button !== 0) return
    if (mouse.metaKey || mouse.ctrlKey || mouse.shiftKey || mouse.altKey) return
    const anchor = findAnchor(event.target)
    if (!anchor) return
    if (anchor.hasAttribute('download')) return
    const targetAttr = anchor.getAttribute('target')
    if (targetAttr && targetAttr !== '_self') return
    if (!leavesCurrentPage(anchor)) return

    event.preventDefault()
    event.stopPropagation()
    const destination = anchor.href
    void this.confirmLeave(undefined, destination).then((allowed) => {
      if (!allowed || this.disposed) return
      this.allowUnload()
      if (!anchor.isConnected) {
        this.host?.location?.assign(destination)
        return
      }
      this.repeatingClick = true
      try {
        anchor.click()
      } finally {
        this.repeatingClick = false
      }
    })
  }

  /** The person has already agreed to leave: do not let the browser ask a second time. */
  private allowUnload(): void {
    clearTimeout(this.confirmedUnload)
    this.confirmedUnload = setTimeout(() => { this.confirmedUnload = undefined }, CONFIRMED_UNLOAD_MS)
  }

  private syncListeners(): void {
    if (!this.host || this.disposed) return
    const shouldBind = this.dirty
    if (shouldBind && !this.beforeUnloadBound) {
      this.host.addEventListener('beforeunload', this.handleBeforeUnload as EventListener)
      this.beforeUnloadBound = true
    } else if (!shouldBind && this.beforeUnloadBound) {
      this.host.removeEventListener('beforeunload', this.handleBeforeUnload as EventListener)
      this.beforeUnloadBound = false
    }

    const shouldBindClick = shouldBind && this.interceptLinks && typeof document !== 'undefined'
    if (shouldBindClick && !this.clickBound) {
      document.addEventListener('click', this.handleClick, true)
      this.clickBound = true
    } else if (!shouldBindClick && this.clickBound && typeof document !== 'undefined') {
      document.removeEventListener('click', this.handleClick, true)
      this.clickBound = false
    }
  }

  private emit(): void {
    this.snapshot = { dirty: this.dirty, promptActive: this.promptActive }
    for (const listener of this.listeners) listener()
  }

  getSnapshot(): UnsavedChangesSnapshot {
    return this.snapshot
  }

  isDirty(): boolean {
    return this.dirty
  }

  setDirty(dirty: boolean): void {
    const next = Boolean(dirty)
    if (this.disposed || this.dirty === next) return
    this.dirty = next
    this.syncListeners()
    this.emit()
  }

  markDirty(): void {
    this.setDirty(true)
  }

  markClean(): void {
    this.setDirty(false)
  }

  setMessage(message: string): void {
    this.customMessage = message || undefined
  }

  /** Use the texts of another locale provider, for example after the user changed the language. */
  setI18n(i18n: I18nContextValue | undefined): void {
    this.i18n = i18n
  }

  private get message(): string {
    const { t } = this.i18n ?? englishI18n
    return this.customMessage ?? t('unsavedChanges.leave', 'You have unsaved changes. Are you sure you want to leave?')
  }

  /** Ask the user before leaving in-app. Resolves immediately to `true` when clean. */
  async confirmLeave(customMessage?: string, destination?: string): Promise<boolean> {
    if (this.disposed || !this.dirty) return true
    if (this.promptActive) return false
    const promptMessage = customMessage ?? this.message
    this.promptActive = true
    this.emit()
    try {
      let allowed: boolean
      if (this.customConfirm) {
        allowed = Boolean(await this.customConfirm(promptMessage))
      } else if (this.host && typeof this.host.confirm === 'function') {
        allowed = Boolean(this.host.confirm(promptMessage))
      } else {
        allowed = true
      }
      if (!allowed) this.onBlocked?.('navigation', destination)
      return allowed
    } finally {
      this.promptActive = false
      if (!this.disposed) this.emit()
    }
  }

  /** Run an in-app navigation callback only if the form is clean or the user confirms. */
  async guardNavigation(navigate: () => void | Promise<void>, customMessage?: string): Promise<boolean> {
    const allowed = await this.confirmLeave(customMessage)
    if (!allowed || this.disposed) return false
    if (this.dirty) this.allowUnload()
    await navigate()
    return true
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    clearTimeout(this.confirmedUnload)
    this.confirmedUnload = undefined
    if (this.host && this.beforeUnloadBound) {
      this.host.removeEventListener('beforeunload', this.handleBeforeUnload as EventListener)
      this.beforeUnloadBound = false
    }
    if (this.clickBound && typeof document !== 'undefined') {
      document.removeEventListener('click', this.handleClick, true)
      this.clickBound = false
    }
    this.listeners.clear()
  }
}

export function createUnsavedChanges(options?: UnsavedChangesOptions): UnsavedChangesController {
  return new UnsavedChangesController(options)
}
