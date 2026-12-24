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
import { getCurrentInstance, inject, type InjectionKey, type VNodeChild } from 'vue'

export type {
  ToastQueue,
  ToastQueueOptions,
  ToastQueueItem,
  ToastQueueItemOptions,
  ToastQueueSnapshot,
  ToastPromiseValue,
  ToastPromiseOptions,
}

export type ToastContent = VNodeChild | (() => VNodeChild)

export const TOAST_QUEUE_KEY: InjectionKey<() => ToastQueue<ToastContent>> = Symbol('umstack-toast-queue')

export function createToastQueue<TContent = ToastContent>(
  options?: ToastQueueOptions,
): ToastQueue<TContent> {
  return createCoreToastQueue<TContent>(options)
}

export const defaultToastQueue = createToastQueue<ToastContent>()

export function useToast(queue?: ToastQueue<ToastContent>): ToastQueue<ToastContent> {
  if (queue) return queue
  const getter = getCurrentInstance() ? inject(TOAST_QUEUE_KEY, undefined) : undefined
  return getter?.() ?? defaultToastQueue
}
