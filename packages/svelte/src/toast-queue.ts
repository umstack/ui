import { createToastQueue as createCoreToastQueue } from '@umstack/core'
import type {
  ToastPromiseOptions,
  ToastPromiseValue,
  ToastQueue,
  ToastQueueItem,
  ToastQueueItemOptions,
  ToastQueueOptions,
  ToastQueueSnapshot,
} from '@umstack/core'
import { getContext, hasContext, type Snippet } from 'svelte'

export type {
  ToastQueue,
  ToastQueueOptions,
  ToastQueueItem,
  ToastQueueItemOptions,
  ToastQueueSnapshot,
  ToastPromiseValue,
  ToastPromiseOptions,
}

export type ToastContent = string | Snippet

export const TOAST_QUEUE_KEY = Symbol('umstack-toast-queue')

export function createToastQueue<TContent = ToastContent>(
  options?: ToastQueueOptions,
): ToastQueue<TContent> {
  return createCoreToastQueue<TContent>(options)
}

export const defaultToastQueue = createToastQueue<ToastContent>()

export function useToast(queue?: ToastQueue<ToastContent>): ToastQueue<ToastContent> {
  if (queue) return queue
  try {
    const getter = hasContext(TOAST_QUEUE_KEY)
      ? getContext<() => ToastQueue<ToastContent>>(TOAST_QUEUE_KEY)
      : undefined
    return getter?.() ?? defaultToastQueue
  } catch {
    return defaultToastQueue
  }
}
