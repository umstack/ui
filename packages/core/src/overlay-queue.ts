export type OverlayPriority = 'normal' | 'high'

export interface OverlayQueueEntry {
  readonly id: string
  readonly priority: OverlayPriority
  readonly label?: string
  readonly activate?: () => void
  readonly deactivate?: () => void
}

export interface OverlayQueueEnqueueOptions {
  id: string
  priority?: OverlayPriority
  label?: string
  activate?: () => void
  deactivate?: () => void
}

export interface OverlayQueueSnapshot {
  readonly active: OverlayQueueEntry | undefined
  readonly queued: readonly OverlayQueueEntry[]
}

export interface OverlayQueue {
  enqueue: (options: OverlayQueueEnqueueOptions) => boolean
  release: (id: string) => void
  has: (id: string) => boolean
  isActive: (id: string) => boolean
  clear: () => void
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => OverlayQueueSnapshot
  getServerSnapshot: () => OverlayQueueSnapshot
}

export interface OverlayLayer {
  readonly id: string
  readonly element: HTMLElement
  readonly close?: () => void
}

const EMPTY_SNAPSHOT: OverlayQueueSnapshot = Object.freeze({
  active: undefined,
  queued: Object.freeze([]),
})

/**
 * Framework-free FIFO/priority queue ensuring at most one queued dialog or overlay
 * is open at a time. Supports SSR-safe external store subscriptions.
 */
export function createOverlayQueue(): OverlayQueue {
  let active: OverlayQueueEntry | undefined
  let queued: OverlayQueueEntry[] = []
  let snapshot: OverlayQueueSnapshot = EMPTY_SNAPSHOT
  const listeners = new Set<() => void>()

  function emit() {
    snapshot = Object.freeze({
      active,
      queued: queued.slice(),
    })
    for (const listener of [...listeners]) listener()
  }

  function toEntry(options: OverlayQueueEnqueueOptions): OverlayQueueEntry {
    return {
      id: options.id,
      priority: options.priority ?? 'normal',
      label: options.label,
      activate: options.activate,
      deactivate: options.deactivate,
    }
  }

  function enqueue(options: OverlayQueueEnqueueOptions): boolean {
    const entry = toEntry(options)
    if (active?.id === entry.id) {
      active = entry
      return true
    }
    const existingIndex = queued.findIndex(item => item.id === entry.id)
    if (existingIndex >= 0) {
      queued[existingIndex] = entry
      return false
    }
    if (!active) {
      active = entry
      emit()
      entry.activate?.()
      return true
    }
    if (entry.priority === 'high') {
      const insertAt = queued.findIndex(item => item.priority !== 'high')
      if (insertAt < 0) queued.push(entry)
      else queued.splice(insertAt, 0, entry)
    } else {
      queued.push(entry)
    }
    emit()
    return false
  }

  function release(id: string): void {
    if (active?.id === id) {
      const previous = active
      const next = queued.shift()
      active = next
      emit()
      previous.deactivate?.()
      next?.activate?.()
      return
    }
    const index = queued.findIndex(item => item.id === id)
    if (index >= 0) {
      queued.splice(index, 1)
      emit()
    }
  }

  function has(id: string): boolean {
    return active?.id === id || queued.some(item => item.id === id)
  }

  function isActive(id: string): boolean {
    return active?.id === id
  }

  function clear(): void {
    if (!active && queued.length === 0) return
    const previous = active
    active = undefined
    queued = []
    emit()
    previous?.deactivate?.()
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  return {
    enqueue,
    release,
    has,
    isActive,
    clear,
    subscribe,
    getSnapshot: () => snapshot,
    getServerSnapshot: () => EMPTY_SNAPSHOT,
  }
}

const documentQueues = new WeakMap<Document, OverlayQueue>()
let fallbackQueue: OverlayQueue | undefined

/** Shared per-document dialog queue so queued dialogs never open simultaneously. */
export function getDialogQueue(doc?: Document): OverlayQueue {
  const target = doc ?? (typeof document !== 'undefined' ? document : undefined)
  if (!target) {
    fallbackQueue ??= createOverlayQueue()
    return fallbackQueue
  }
  let queue = documentQueues.get(target)
  if (!queue) {
    queue = createOverlayQueue()
    documentQueues.set(target, queue)
  }
  return queue
}

/* ── Per-document overlay stack (nested Escape order) ─────────────────────── */

const overlayStacks = new WeakMap<Document, OverlayLayer[]>()

function stackFor(doc: Document): OverlayLayer[] {
  let stack = overlayStacks.get(doc)
  if (!stack) {
    stack = []
    overlayStacks.set(doc, stack)
  }
  return stack
}

export function pushOverlayLayer(doc: Document, layer: OverlayLayer): void {
  const stack = stackFor(doc)
  const index = stack.findIndex(item => item.id === layer.id)
  if (index >= 0) stack.splice(index, 1)
  stack.push(layer)
}

export function removeOverlayLayer(doc: Document, id: string): void {
  const stack = overlayStacks.get(doc)
  if (!stack) return
  const index = stack.findIndex(item => item.id === id)
  if (index >= 0) stack.splice(index, 1)
  if (stack.length === 0) overlayStacks.delete(doc)
}

export function getTopOverlayLayer(doc: Document): OverlayLayer | undefined {
  const stack = overlayStacks.get(doc)
  return stack && stack.length > 0 ? stack[stack.length - 1] : undefined
}

export function isTopOverlayLayer(doc: Document, id: string): boolean {
  const top = getTopOverlayLayer(doc)
  return !top || top.id === id
}

export function getOverlayStack(doc: Document): readonly OverlayLayer[] {
  return overlayStacks.get(doc)?.slice() ?? []
}

/* ── Private ref-counted scroll lock (second-pass candidate for interaction-hooks 631) ── */

interface ScrollLockState {
  owners: Set<string>
  previousOverflow: string
  previousPaddingInlineEnd: string
}

const scrollLocks = new WeakMap<Document, ScrollLockState>()

export function acquireOverlayScrollLock(doc: Document, ownerId: string): void {
  let state = scrollLocks.get(doc)
  if (!state) {
    const root = doc.documentElement
    state = {
      owners: new Set(),
      previousOverflow: root.style.overflow,
      previousPaddingInlineEnd: root.style.paddingInlineEnd,
    }
    scrollLocks.set(doc, state)
    const view = doc.defaultView
    const scrollbarWidth = view && view.innerWidth > 0 && root.clientWidth > 0
      ? Math.max(0, view.innerWidth - root.clientWidth)
      : 0
    root.setAttribute('data-um-scroll-locked', '')
    root.style.overflow = 'hidden'
    if (scrollbarWidth > 0) {
      root.style.paddingInlineEnd = `${scrollbarWidth}px`
    }
  }
  state.owners.add(ownerId)
}

export function releaseOverlayScrollLock(doc: Document, ownerId: string): void {
  const state = scrollLocks.get(doc)
  if (!state) return
  state.owners.delete(ownerId)
  if (state.owners.size > 0) return
  scrollLocks.delete(doc)
  const root = doc.documentElement
  root.removeAttribute('data-um-scroll-locked')
  root.style.overflow = state.previousOverflow
  root.style.paddingInlineEnd = state.previousPaddingInlineEnd
}

export function isOverlayScrollLocked(doc?: Document): boolean {
  const target = doc ?? (typeof document !== 'undefined' ? document : undefined)
  if (!target) return false
  const state = scrollLocks.get(target)
  return Boolean(state && state.owners.size > 0)
}
