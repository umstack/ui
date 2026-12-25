export interface PageVisibilitySnapshot {
  readonly visible: boolean
  readonly hidden: boolean
  readonly state: DocumentVisibilityState
}

export function readPageVisibility(): PageVisibilitySnapshot {
  if (typeof document === 'undefined') {
    return { visible: true, hidden: false, state: 'visible' }
  }
  const hidden = Boolean(document.hidden || document.visibilityState === 'hidden')
  const state: DocumentVisibilityState = hidden ? 'hidden' : 'visible'
  return { visible: !hidden, hidden, state }
}

/**
 * Observe `document` visibility changes (`visible` / `hidden`).
 * Returns a cleanup function that removes the listener.
 */
export function observePageVisibility(listener: (snapshot: PageVisibilitySnapshot) => void): () => void {
  if (typeof document === 'undefined') {
    listener({ visible: true, hidden: false, state: 'visible' })
    return () => {}
  }
  const handle = () => listener(readPageVisibility())
  handle()
  document.addEventListener('visibilitychange', handle)
  return () => {
    document.removeEventListener('visibilitychange', handle)
  }
}

/**
 * Stateful page visibility controller safe for SSR and framework bindings.
 */
export class PageVisibilityController {
  private readonly listeners = new Set<() => void>()
  private snapshot: PageVisibilitySnapshot
  private stopObserve: (() => void) | undefined
  private disposed = false

  constructor() {
    this.snapshot = readPageVisibility()
    if (typeof document !== 'undefined') {
      this.stopObserve = observePageVisibility((next) => {
        if (this.disposed) return
        if (next.state === this.snapshot.state && next.visible === this.snapshot.visible) return
        this.snapshot = next
        for (const listener of this.listeners) listener()
      })
    }
  }

  getSnapshot(): PageVisibilitySnapshot {
    return this.snapshot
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
    this.stopObserve?.()
    this.stopObserve = undefined
    this.listeners.clear()
  }
}

export function createPageVisibility(): PageVisibilityController {
  return new PageVisibilityController()
}
