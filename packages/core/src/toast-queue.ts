import type { SemanticColor, ToastVariant } from './types.js'

export interface ToastQueueItemOptions<TContent = unknown> {
  title?: TContent
  description?: TContent
  icon?: TContent
  action?: TContent
  color?: SemanticColor
  variant?: ToastVariant
  /** Milliseconds; 0 keeps the toast until explicitly dismissed. Defaults to queue defaultDuration (5000). */
  duration?: number
  /** Whether a dismiss button is shown. Defaults to true. */
  closeable?: boolean
  onClose?: () => void
}

export interface ToastQueueItem<TContent = unknown> {
  readonly id: string
  readonly title?: TContent
  readonly description?: TContent
  readonly icon?: TContent
  readonly action?: TContent
  readonly color?: SemanticColor
  readonly variant?: ToastVariant
  readonly duration: number
  readonly closeable: boolean
  readonly onClose?: () => void
  readonly timerRevision: number
}

export type ToastPromiseValue<TContent = unknown> = TContent | ToastQueueItemOptions<TContent>

export interface ToastPromiseOptions<T, TContent = unknown> {
  loading: ToastPromiseValue<TContent>
  success: ToastPromiseValue<TContent> | ((value: T) => ToastPromiseValue<TContent>)
  error: ToastPromiseValue<TContent> | ((error: unknown) => ToastPromiseValue<TContent>)
}

export interface ToastQueueOptions {
  /** Maximum number of simultaneously visible toasts; remaining items wait in FIFO order. Defaults to 5. */
  maxVisible?: number
  /** Default auto-dismiss duration in milliseconds. Defaults to 5000. */
  defaultDuration?: number
}

export interface ToastQueueSnapshot<TContent = unknown> {
  readonly visible: readonly ToastQueueItem<TContent>[]
  readonly queued: readonly ToastQueueItem<TContent>[]
}

export interface ToastQueue<TContent = unknown> {
  add: (options: ToastQueueItemOptions<TContent>) => string
  update: (id: string, options: Partial<ToastQueueItemOptions<TContent>>) => boolean
  dismiss: (id: string) => void
  clear: () => void
  promise: <T>(target: Promise<T>, options: ToastPromiseOptions<T, TContent>) => Promise<T>
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => ToastQueueSnapshot<TContent>
  getServerSnapshot: () => ToastQueueSnapshot<TContent>
}

const OPTION_KEYS = new Set<string>([
  'title',
  'description',
  'icon',
  'action',
  'color',
  'variant',
  'duration',
  'closeable',
  'onClose',
])

const EMPTY_SNAPSHOT: ToastQueueSnapshot<never> = Object.freeze({
  visible: Object.freeze([]),
  queued: Object.freeze([]),
})

function normalizeDuration(value: number | undefined, fallback: number): number {
  const resolved = value === undefined ? fallback : value
  return Number.isFinite(resolved) && resolved > 0 ? resolved : 0
}

function isToastItemOptions<TContent>(
  value: ToastPromiseValue<TContent>,
): value is ToastQueueItemOptions<TContent> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  if ('$$typeof' in value) return false
  const proto = Object.getPrototypeOf(value)
  if (proto !== Object.prototype && proto !== null) return false
  return Object.keys(value).some((key) => OPTION_KEYS.has(key))
}

function normalizePromiseValue<TContent>(
  value: ToastPromiseValue<TContent>,
): ToastQueueItemOptions<TContent> {
  return isToastItemOptions(value) ? value : { title: value }
}

/**
 * Framework-free toast queue with visible/waiting capacity, in-place updates,
 * promise lifecycle tracking, and SSR-safe external store subscriptions.
 */
export function createToastQueue<TContent = unknown>(
  options?: ToastQueueOptions,
): ToastQueue<TContent> {
  const maxVisible = options?.maxVisible === undefined
    ? 5
    : options.maxVisible === Infinity
      ? Infinity
      : Math.max(1, Math.floor(options.maxVisible))
  const defaultDuration = normalizeDuration(options?.defaultDuration, 5000)

  let counter = 0
  let visible: ToastQueueItem<TContent>[] = []
  let queued: ToastQueueItem<TContent>[] = []
  let snapshot: ToastQueueSnapshot<TContent> = EMPTY_SNAPSHOT
  const listeners = new Set<() => void>()

  function emit() {
    snapshot = Object.freeze({
      visible: visible.slice(),
      queued: queued.slice(),
    })
    for (const listener of listeners) listener()
  }

  function add(itemOptions: ToastQueueItemOptions<TContent>): string {
    const id = `toast-${++counter}`
    const item: ToastQueueItem<TContent> = {
      id,
      title: itemOptions.title,
      description: itemOptions.description,
      icon: itemOptions.icon,
      action: itemOptions.action,
      color: itemOptions.color,
      variant: itemOptions.variant,
      duration: normalizeDuration(itemOptions.duration, defaultDuration),
      closeable: itemOptions.closeable !== false,
      onClose: itemOptions.onClose,
      timerRevision: 0,
    }
    if (visible.length < maxVisible) visible.push(item)
    else queued.push(item)
    emit()
    return id
  }

  function update(id: string, patch: Partial<ToastQueueItemOptions<TContent>>): boolean {
    const patchItem = (existing: ToastQueueItem<TContent>): ToastQueueItem<TContent> => {
      const hasDuration = 'duration' in patch
      return {
        id: existing.id,
        title: 'title' in patch ? patch.title : existing.title,
        description: 'description' in patch ? patch.description : existing.description,
        icon: 'icon' in patch ? patch.icon : existing.icon,
        action: 'action' in patch ? patch.action : existing.action,
        color: 'color' in patch ? patch.color : existing.color,
        variant: 'variant' in patch ? patch.variant : existing.variant,
        duration: hasDuration
          ? normalizeDuration(patch.duration, defaultDuration)
          : existing.duration,
        closeable: 'closeable' in patch ? patch.closeable !== false : existing.closeable,
        onClose: 'onClose' in patch ? patch.onClose : existing.onClose,
        timerRevision: hasDuration ? existing.timerRevision + 1 : existing.timerRevision,
      }
    }

    const visibleIndex = visible.findIndex((item) => item.id === id)
    if (visibleIndex >= 0) {
      visible[visibleIndex] = patchItem(visible[visibleIndex]!)
      emit()
      return true
    }

    const queuedIndex = queued.findIndex((item) => item.id === id)
    if (queuedIndex >= 0) {
      queued[queuedIndex] = patchItem(queued[queuedIndex]!)
      emit()
      return true
    }

    return false
  }

  function dismiss(id: string): void {
    let removed: ToastQueueItem<TContent> | undefined
    const visibleIndex = visible.findIndex((item) => item.id === id)
    if (visibleIndex >= 0) {
      ;[removed] = visible.splice(visibleIndex, 1)
      while (visible.length < maxVisible && queued.length > 0) {
        visible.push(queued.shift()!)
      }
    } else {
      const queuedIndex = queued.findIndex((item) => item.id === id)
      if (queuedIndex >= 0) {
        ;[removed] = queued.splice(queuedIndex, 1)
      }
    }
    if (!removed) return
    emit()
    removed.onClose?.()
  }

  function clear(): void {
    if (visible.length === 0 && queued.length === 0) return
    const removed = [...visible, ...queued]
    visible = []
    queued = []
    emit()
    for (const item of removed) item.onClose?.()
  }

  function promise<T>(
    target: Promise<T>,
    promiseOptions: ToastPromiseOptions<T, TContent>,
  ): Promise<T> {
    const loadingOpts = normalizePromiseValue(promiseOptions.loading)
    const id = add({ duration: 0, ...loadingOpts })

    void target.then(
      (value) => {
        const raw = typeof promiseOptions.success === 'function'
          ? (promiseOptions.success as (v: T) => ToastPromiseValue<TContent>)(value)
          : promiseOptions.success
        const next = normalizePromiseValue(raw)
        update(id, {
          color: 'success',
          duration: defaultDuration,
          description: undefined,
          icon: undefined,
          action: undefined,
          ...next,
        })
      },
      (error) => {
        const raw = typeof promiseOptions.error === 'function'
          ? (promiseOptions.error as (e: unknown) => ToastPromiseValue<TContent>)(error)
          : promiseOptions.error
        const next = normalizePromiseValue(raw)
        update(id, {
          color: 'danger',
          duration: defaultDuration,
          description: undefined,
          icon: undefined,
          action: undefined,
          ...next,
        })
      },
    )

    return target
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  return {
    add,
    update,
    dismiss,
    clear,
    promise,
    subscribe,
    getSnapshot: () => snapshot,
    getServerSnapshot: () => EMPTY_SNAPSHOT,
  }
}
