import { callListener } from './call-listener.js'

/**
 * `high` waits before `normal`. `immediate` does not wait: it opens above the dialog that is open now, for
 * messages that lose their meaning when they come late, such as a session that is about to end.
 */
export type OverlayPriority = 'normal' | 'high' | 'immediate'

export interface OverlayQueueEntry {
  readonly id: string
  readonly priority: OverlayPriority
  readonly label?: string
  /** Called once, when the entry may open. */
  readonly activate?: () => void
  /** Called when the entry was open and left the queue. */
  readonly deactivate?: () => void
}

export interface OverlayQueueEnqueueOptions extends Omit<OverlayQueueEntry, 'priority'> {
  priority?: OverlayPriority
}

export interface OverlayQueueSnapshot {
  readonly active: OverlayQueueEntry | undefined
  readonly queued: readonly OverlayQueueEntry[]
}

export interface OverlayQueue {
  /** Add an entry, or update the one with the same `id`. Returns whether it is open. */
  enqueue: (options: OverlayQueueEnqueueOptions) => boolean
  release: (id: string) => void
  has: (id: string) => boolean
  isActive: (id: string) => boolean
  clear: () => void
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => OverlayQueueSnapshot
  getServerSnapshot: () => OverlayQueueSnapshot
}

interface OpenEntry {
  entry: OverlayQueueEntry
  activated: boolean
}

const EMPTY_SNAPSHOT: OverlayQueueSnapshot = Object.freeze({ active: undefined, queued: Object.freeze([]) })

/** Lets one dialog open at a time; the others wait for their turn. Usable as an external store, also on a server. */
export function createOverlayQueue(): OverlayQueue {
  /** The entry on top is the active one. Entries below it were covered by an `immediate` one. */
  let open: OpenEntry[] = []
  let queued: OverlayQueueEntry[] = []
  let snapshot = EMPTY_SNAPSHOT
  const listeners = new Set<() => void>()

  const findOpen = (id: string) => open.find(item => item.entry.id === id)

  function emit() {
    snapshot = Object.freeze({ active: open.at(-1)?.entry, queued: Object.freeze(queued.slice()) })
    for (const listener of [...listeners]) callListener(listener, undefined)
  }

  // A listener may already have released or activated the entry.
  function activate(item: OpenEntry) {
    if (item.activated || !open.includes(item)) return
    item.activated = true
    item.entry.activate?.()
  }

  function insert(entry: OverlayQueueEntry) {
    const index = entry.priority === 'high' ? queued.findIndex(item => item.priority !== 'high') : -1
    if (index < 0) queued.push(entry)
    else queued.splice(index, 0, entry)
  }

  function enqueue(options: OverlayQueueEnqueueOptions): boolean {
    const entry: OverlayQueueEntry = { ...options, priority: options.priority ?? 'normal' }
    const known = findOpen(entry.id)
    if (known) {
      known.entry = entry
      return true
    }
    const index = queued.findIndex(item => item.id === entry.id)
    if (index >= 0 && queued[index]!.priority === entry.priority) {
      queued[index] = entry
      return false
    }
    if (index >= 0) queued.splice(index, 1)
    if (open.length > 0 && entry.priority !== 'immediate') {
      insert(entry)
      emit()
      return false
    }
    const item = { entry, activated: false }
    open.push(item)
    emit()
    activate(item)
    return findOpen(entry.id) !== undefined
  }

  function release(id: string): void {
    const item = findOpen(id)
    if (!item) {
      const index = queued.findIndex(entry => entry.id === id)
      if (index < 0) return
      queued.splice(index, 1)
      emit()
      return
    }
    open = open.filter(other => other !== item)
    const next = open.length === 0 ? queued.shift() : undefined
    const nextItem = next && { entry: next, activated: false }
    if (nextItem) open.push(nextItem)
    emit()
    item.entry.deactivate?.()
    if (nextItem) activate(nextItem)
  }

  return {
    enqueue,
    release,
    has: id => findOpen(id) !== undefined || queued.some(entry => entry.id === id),
    isActive: id => open.at(-1)?.entry.id === id,
    clear() {
      if (open.length === 0 && queued.length === 0) return
      const previous = open
      open = []
      queued = []
      emit()
      for (const item of previous.reverse()) item.entry.deactivate?.()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => EMPTY_SNAPSHOT,
  }
}

const documentQueues = new WeakMap<Document, OverlayQueue>()

/** The queue that `queue` without a value uses: one for each document. A server gets a new, empty one each time. */
export function getDialogQueue(doc: Document | undefined = globalThis.document): OverlayQueue {
  if (!doc) return createOverlayQueue()
  let queue = documentQueues.get(doc)
  if (!queue) documentQueues.set(doc, queue = createOverlayQueue())
  return queue
}
