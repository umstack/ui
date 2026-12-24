import { on, ref } from '@remix-run/component'
import type { Handle, MixValue, RemixNode } from '@remix-run/component'
import { cls, createToastQueue as createCoreToastQueue, ToastTimer, bindToastTimer } from '@umstack/core'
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
import '@umstack/core/css/toast'

export type {
  ToastQueue,
  ToastQueueOptions,
  ToastQueueItem,
  ToastQueueItemOptions,
  ToastQueueSnapshot,
  ToastPromiseValue,
  ToastPromiseOptions,
}

export function createToastQueue<TContent = RemixNode>(
  options?: ToastQueueOptions,
): ToastQueue<TContent> {
  return createCoreToastQueue<TContent>(options)
}

export const defaultToastQueue = createToastQueue<RemixNode>()

export type ToastHandle = Pick<Handle, 'context'>

export function useToast(queue?: ToastQueue<RemixNode>): ToastQueue<RemixNode>
export function useToast(handle: ToastHandle, queue?: ToastQueue<RemixNode>): ToastQueue<RemixNode>
export function useToast(
  handleOrQueue?: ToastHandle | ToastQueue<RemixNode>,
  queue?: ToastQueue<RemixNode>,
): ToastQueue<RemixNode> {
  if (handleOrQueue && 'context' in handleOrQueue) {
    return queue ?? handleOrQueue.context.get(Toaster)?.() ?? defaultToastQueue
  }
  return handleOrQueue ?? defaultToastQueue
}

export interface ToastRegionSetup {
  placement?: ToastPlacement
}

export interface ToastRegionProps {
  placement?: ToastPlacement
  label?: string
  class?: string
  mix?: MixValue<HTMLDivElement>
  children?: RemixNode
}

export function ToastRegion(handle: Handle<ToastRegionProps & { setup?: ToastRegionSetup }>) {
  const setup = handle.props.setup ?? {}

  const bind = ref((node: HTMLDivElement, signal) => {
    if (typeof node.showPopover === 'function' && !node.matches(':popover-open')) {
      node.showPopover()
    }
    signal.addEventListener('abort', () => {
      if (typeof node.hidePopover === 'function' && node.matches(':popover-open')) {
        node.hidePopover()
      }
    }, { once: true })
  })

  return () => {
    const { placement = setup.placement, class: className, mix, children, label = 'Notifications' } = handle.props
    const mixins = mix === undefined ? bind : Array.isArray(mix) ? [bind, ...mix] : [bind, mix]
    return (
      <div
        class={cls('toast-region', className)}
        popover="manual"
        mix={mixins}
        data-placement={placement}
        role="region"
        aria-label={label}
        aria-live="polite"
      >
        {children}
      </div>
    )
  }
}

export interface ToastSetup {
  color?: SemanticColor | string
  variant?: ToastVariant
  closeable?: boolean
}

export interface ToastProps {
  /** Milliseconds; zero disables automatic dismissal. Defaults to 5000. */
  duration?: number
  color?: SemanticColor | string
  variant?: ToastVariant
  closeable?: boolean
  title?: RemixNode
  icon?: RemixNode
  action?: RemixNode
  onClose?: () => void
  class?: string
  children?: RemixNode
  toastId?: string
  timerRevision?: number
}

export function Toast(handle: Handle<ToastProps & { setup?: ToastSetup }>) {
  const setup = handle.props.setup ?? {}

  let props: ToastProps = {}
  let node: HTMLDivElement | undefined
  let lastDuration: number | undefined
  let lastRevision: number | undefined
  const dismiss = () => { timer.stop(); props.onClose?.() }
  const timer = new ToastTimer(dismiss)
  const syncDuration = () => {
    if (!node) return
    const value = props.duration ?? 5000
    const duration = Number.isFinite(value) && value > 0 ? value : 0
    const revision = props.timerRevision ?? 0
    if (duration !== lastDuration || revision !== lastRevision) {
      lastDuration = duration
      lastRevision = revision
      timer.start(duration)
    }
  }
  const bind = ref((element: HTMLDivElement, signal) => {
    node = element
    const cleanup = bindToastTimer(element, timer)
    syncDuration()
    signal.addEventListener('abort', () => { cleanup(); timer.stop(); node = undefined }, { once: true })
  })

  return () => {
    const next = handle.props

    props = next
    const {
      title,
      icon,
      action,
      class: className,
      children,
      duration = 5000,
      toastId,
      timerRevision = 0,
    } = props
    const color = props.color ?? setup.color
    const variant = props.variant ?? setup.variant
    const closeable = props.closeable ?? setup.closeable
    handle.queueTask(syncDuration)
    return (
      <div
        class={cls('toast', className)}
        role="alert"
        mix={bind}
        data-variant={variant}
        data-color={color}
        data-toast-id={toastId}
      >
        {icon && <span class="toast-icon" aria-hidden="true">{icon}</span>}
        <div class="toast-body">
          {title && <div class="toast-title">{title}</div>}
          {children && <div class="toast-description">{children}</div>}
        </div>
        {action && <div class="toast-action">{action}</div>}
        {closeable && (
          <button
            type="button"
            class="toast-close"
            aria-label="Dismiss"
            mix={[on('click', dismiss)]}
          >
            <svg
              aria-hidden="true"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <line x1="18" x2="6" y1="6" y2="18" />
              <line x1="6" x2="18" y1="6" y2="18" />
            </svg>
          </button>
        )}
        {Number.isFinite(duration) && duration > 0 && (
          <div
            key={`${duration}-${timerRevision}`}
            class="toast-progress"
            aria-hidden="true"
            style={{ '--toast-duration': `${duration}ms` }}
          />
        )}
      </div>
    )
  }
}

export interface ToasterProps {
  queue?: ToastQueue<RemixNode>
  placement?: ToastPlacement
  label?: string
  class?: string
  children?: RemixNode
}

export function Toaster(handle: Handle<ToasterProps, () => ToastQueue<RemixNode>>) {
  let activeQueue = handle.props.queue ?? defaultToastQueue
  handle.context.set(() => activeQueue)

  // Start from the empty server snapshot for SSR/hydration safety; queueTask subscribes on the client.
  let snapshot: ToastQueueSnapshot<RemixNode> = activeQueue.getServerSnapshot()
  let subscribedQueue: ToastQueue<RemixNode> | undefined
  let queueVersion = 0
  let stopQueue: (() => void) | undefined
  let abortBound = false
  let regionEl: HTMLDivElement | undefined
  let previousFocus: HTMLElement | null = null
  let focusedToast: { id: string; index: number } | null = null
  let pendingFocus: { index: number } | null = null

  const cleanup = () => {
    stopQueue?.()
    stopQueue = undefined
    subscribedQueue = undefined
    regionEl = undefined
  }

  const syncQueue = () => {
    if (handle.signal.aborted) {
      cleanup()
      return
    }
    if (!abortBound) {
      abortBound = true
      handle.signal.addEventListener('abort', cleanup, { once: true })
    }
    const target = activeQueue
    if (subscribedQueue !== target) {
      stopQueue?.()
      subscribedQueue = target
      queueVersion += 1
      stopQueue = target.subscribe(() => {
        if (handle.signal.aborted || subscribedQueue !== target) return
        snapshot = target.getSnapshot()
        void handle.update()
      })
      const next = target.getSnapshot()
      if (next !== snapshot) {
        snapshot = next
        void handle.update()
      }
    }
  }

  const restoreFocus = () => {
    if (handle.signal.aborted) return
    const focused = focusedToast
    const focusedRemoved = focused !== null && !snapshot.visible.some((item) => item.id === focused.id)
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
  }

  const bindRegion = ref<HTMLDivElement>((node, signal) => {
    regionEl = node
    node.addEventListener('focusin', (event: FocusEvent) => {
      if (event.relatedTarget instanceof HTMLElement && !node.contains(event.relatedTarget)) {
        previousFocus = event.relatedTarget
      }
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-toast-id]') : null
      const id = target?.dataset.toastId
      if (id) {
        const index = snapshot.visible.findIndex((item) => item.id === id)
        focusedToast = { id, index: Math.max(0, index) }
      }
    }, { signal })

    node.addEventListener('focusout', (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && !node.contains(event.relatedTarget)) {
        focusedToast = null
      }
    }, { signal })

    signal.addEventListener('abort', () => {
      if (regionEl === node) regionEl = undefined
    }, { once: true })
  })

  const dismissToast = (id: string) => {
    const index = snapshot.visible.findIndex((item) => item.id === id)
    const region = regionEl
    if (region) {
      const toastEl = Array.from(region.querySelectorAll<HTMLElement>('[data-toast-id]'))
        .find((node) => node.dataset.toastId === id)
      if (toastEl?.contains(document.activeElement)) {
        pendingFocus = { index: Math.max(0, index) }
      }
    }
    activeQueue.dismiss(id)
  }

  return () => {
    const { queue, placement, label = 'Notifications', class: className, children } = handle.props
    activeQueue = queue ?? defaultToastQueue
    handle.queueTask(syncQueue)
    handle.queueTask(restoreFocus)

    const region = (
      <ToastRegion placement={placement} label={label} class={className} mix={bindRegion}>
        {snapshot.visible.map((item) => (
          <Toast
            key={`${queueVersion}:${item.id}`}
            toastId={item.id}
            timerRevision={item.timerRevision}
            title={item.title}
            icon={item.icon}
            action={item.action}
            color={item.color}
            variant={item.variant}
            closeable={item.closeable}
            duration={item.duration}
            onClose={() => dismissToast(item.id)}
          >
            {item.description}
          </Toast>
        ))}
      </ToastRegion>
    )

    if (children !== undefined) {
      return (
        <>
          {children}
          {region}
        </>
      )
    }

    return region
  }
}
