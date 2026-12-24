import '@umstack/core/css/toast'
import {
  ToastTimer,
  bindToastTimer,
  cls,
  createToastQueue as createCoreToastQueue,
} from '@umstack/core'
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
import {
  createContext,
  createEffect,
  createSignal,
  For,
  isStatic,
  omit,
  onSettled,
  Show,
  untrack,
  useContext,
} from 'solid-js'
import type { ParentProps } from 'solid-js'
import type { JSX } from '@solidjs/web'

export type {
  ToastQueue,
  ToastQueueOptions,
  ToastQueueItem,
  ToastQueueItemOptions,
  ToastQueueSnapshot,
  ToastPromiseValue,
  ToastPromiseOptions,
}

export function createToastQueue<TContent = JSX.Element>(
  options?: ToastQueueOptions,
): ToastQueue<TContent> {
  return createCoreToastQueue<TContent>(options)
}

const defaultToastQueue = createToastQueue<JSX.Element>()
const ToastQueueContext = createContext<ToastQueue<JSX.Element> | null>(null)

export function useToast(queue?: ToastQueue<JSX.Element>): ToastQueue<JSX.Element> {
  const contextQueue = useContext(ToastQueueContext)
  return queue ?? contextQueue ?? defaultToastQueue
}

export interface ToastRegionProps extends ParentProps {
  label?: string
  'aria-label'?: string
  placement?: ToastPlacement
  class?: string
  ref?: (el: HTMLDivElement) => void
}

const TOAST_REGION_LOCAL_KEYS = [
  'children', 'class', 'ref', 'placement', 'label', 'aria-label',
] as const

export function ToastRegion(props: ToastRegionProps) {
  const rest = omit(props, ...TOAST_REGION_LOCAL_KEYS)

  return (
    <div
      ref={props.ref}
      class={cls('toast-region', props.class)}
      data-placement={props.placement}
      role="region"
      aria-label={props['aria-label'] ?? props.label ?? 'Notifications'}
      aria-live="polite"
      {...rest}
    >
      {props.children}
    </div>
  )
}

export interface ToastProps extends ParentProps {
  title?: JSX.Element
  icon?: JSX.Element
  action?: JSX.Element
  color?: SemanticColor | (string & {})
  variant?: ToastVariant | (string & {})
  closeable?: boolean
  exiting?: boolean
  /** Milliseconds; 0 or omitted keeps the toast until explicitly dismissed. */
  duration?: number
  class?: string
  ref?: (el: HTMLDivElement) => void
  onClose?: () => void
}

interface InternalToastProps extends ToastProps {
  toastId?: string
  timerRevision?: number
}

const TOAST_LOCAL_KEYS = [
  'children', 'class', 'ref', 'title', 'icon', 'action', 'color', 'variant',
  'closeable', 'exiting', 'duration', 'onClose', 'toastId', 'timerRevision',
] as const

function ToastView(props: InternalToastProps) {
  const rest = omit(props, ...TOAST_LOCAL_KEYS)
  const activeDuration = () => (
    props.duration !== undefined && Number.isFinite(props.duration) && props.duration > 0
      ? props.duration
      : 0
  )
  const progressKey = () => {
    const duration = activeDuration()
    return duration > 0 ? `${duration}-${props.timerRevision ?? 0}` : false
  }

  let toastEl: HTMLDivElement | undefined
  let timer: ToastTimer | null = null
  let unbindTimer: (() => void) | null = null
  let mounted = false
  let closed = false

  const teardownTimer = () => {
    unbindTimer?.()
    unbindTimer = null
    timer?.stop()
    timer = null
  }

  const triggerClose = () => {
    if (closed) return
    closed = true
    teardownTimer()
    untrack(() => props.onClose)?.()
  }

  const syncTimer = (duration: number) => {
    if (!mounted || closed) return
    if (duration <= 0) {
      teardownTimer()
      return
    }
    if (!timer && toastEl) {
      const nextTimer = new ToastTimer(() => triggerClose())
      timer = nextTimer
      unbindTimer = bindToastTimer(toastEl, nextTimer)
    }
    timer?.start(duration)
  }

  const staticPersistent = untrack(() => isStatic(props, 'duration') && isStatic(props, 'timerRevision') && activeDuration() === 0)

  if (!staticPersistent) {
    onSettled(() => {
      mounted = true
      syncTimer(untrack(activeDuration))
      return () => {
        mounted = false
        teardownTimer()
      }
    })

    createEffect(
      () => (activeDuration() > 0 ? `${activeDuration()}:${props.timerRevision ?? 0}` : ''),
      () => {
        syncTimer(untrack(activeDuration))
      },
    )
  }

  return (
    <div
      ref={(node: HTMLDivElement) => {
        toastEl = node
        untrack(() => props.ref?.(node))
      }}
      class={cls('toast', props.class)}
      role="alert"
      data-variant={props.variant}
      data-color={props.color}
      data-exiting={props.exiting ? 'true' : undefined}
      data-toast-id={props.toastId}
      {...rest}
    >
      <Show when={props.icon}>
        <span class="toast-icon" aria-hidden="true">{props.icon}</span>
      </Show>
      <div class="toast-body">
        <Show when={props.title}>
          <div class="toast-title">{props.title}</div>
        </Show>
        <Show when={props.children}>
          <div class="toast-description">{props.children}</div>
        </Show>
      </div>
      <Show when={props.action}>
        <div class="toast-action">{props.action}</div>
      </Show>
      <Show when={props.closeable}>
        <button
          type="button"
          class="toast-close"
          aria-label="Dismiss"
          onClick={triggerClose}
        >
          <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" x2="6" y1="6" y2="18" />
            <line x1="6" x2="18" y1="6" y2="18" />
          </svg>
        </button>
      </Show>
      <Show when={progressKey()} keyed>
        <div
          class="toast-progress"
          aria-hidden="true"
          style={{ '--toast-duration': `${activeDuration()}ms` }}
        />
      </Show>
    </div>
  )
}

export function Toast(props: ToastProps) {
  return <ToastView {...props} />
}

export interface ToasterProps extends ParentProps {
  queue?: ToastQueue<JSX.Element>
  placement?: ToastPlacement
  label?: string
  'aria-label'?: string
  class?: string
  ref?: (el: HTMLDivElement) => void
}

export function Toaster(props: ToasterProps) {
  const activeQueue = () => props.queue ?? defaultToastQueue
  const [snapshot, setSnapshot] = createSignal<ToastQueueSnapshot<JSX.Element>>(
    untrack(activeQueue).getServerSnapshot(),
  )

  let regionEl: HTMLDivElement | undefined
  let previousFocus: HTMLElement | null = null
  let focusedToast: { id: string; index: number } | null = null
  let pendingFocus: { index: number } | null = null

  createEffect(activeQueue, (queue) => {
    setSnapshot(queue.getSnapshot())
    return queue.subscribe(() => {
      setSnapshot(queue.getSnapshot())
    })
  })

  onSettled(() => {
    const region = regionEl
    if (!region) return

    const onFocusIn = (event: FocusEvent) => {
      if (event.relatedTarget instanceof HTMLElement && !region.contains(event.relatedTarget)) {
        previousFocus = event.relatedTarget
      }
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-toast-id]') : null
      const id = target?.dataset.toastId
      if (id) {
        const index = untrack(snapshot).visible.findIndex((item) => item.id === id)
        focusedToast = { id, index: Math.max(0, index) }
      }
    }

    const onFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && !region.contains(event.relatedTarget)) {
        focusedToast = null
      }
    }

    region.addEventListener('focusin', onFocusIn)
    region.addEventListener('focusout', onFocusOut)
    return () => {
      region.removeEventListener('focusin', onFocusIn)
      region.removeEventListener('focusout', onFocusOut)
    }
  })

  createEffect(
    () => snapshot().visible,
    (visible) => {
      const focused = focusedToast
      const focusedRemoved = focused !== null && !visible.some((item) => item.id === focused.id)
      const pending = pendingFocus
      if (!pending && !focusedRemoved) return

      const targetIndex = pending ? pending.index : focused!.index
      pendingFocus = null
      focusedToast = null

      const region = regionEl
      const toasts = region ? Array.from(region.querySelectorAll<HTMLElement>('.toast')) : []
      const nextClose = toasts[targetIndex]?.querySelector<HTMLButtonElement>('.toast-close')
        ?? toasts[targetIndex - 1]?.querySelector<HTMLButtonElement>('.toast-close')
        ?? region?.querySelector<HTMLButtonElement>('.toast-close')

      if (nextClose?.isConnected) {
        nextClose.focus()
      } else if (previousFocus?.isConnected) {
        previousFocus.focus()
      }
    },
  )

  const dismissToast = (id: string, index: number) => {
    const region = regionEl
    if (region) {
      const toastNode = Array.from(region.querySelectorAll<HTMLElement>('[data-toast-id]'))
        .find((node) => node.dataset.toastId === id)
      if (toastNode?.contains(document.activeElement)) {
        pendingFocus = { index }
      }
    }
    untrack(activeQueue).dismiss(id)
  }

  const renderRegion = () => (
    <ToastRegion
      ref={(node: HTMLDivElement) => {
        regionEl = node
        untrack(() => props.ref?.(node))
      }}
      placement={props.placement}
      label={props.label}
      aria-label={props['aria-label']}
      class={props.class}
    >
      <For each={snapshot().visible} keyed={(item) => item.id}>
        {(item, index) => (
          <ToastView
            toastId={item().id}
            timerRevision={item().timerRevision}
            title={item().title}
            icon={item().icon}
            action={item().action}
            color={item().color}
            variant={item().variant}
            closeable={item().closeable}
            duration={item().duration}
            onClose={() => dismissToast(item().id, index())}
          >
            {item().description}
          </ToastView>
        )}
      </For>
    </ToastRegion>
  )

  return (
    <ToastQueueContext value={activeQueue()}>
      {props.children}
      {renderRegion()}
    </ToastQueueContext>
  )
}
