import '@umstack/core/css/toast'
import {
  ToastTimer,
  bindToastTimer,
  cls,
  createToastQueue as createCoreToastQueue,
  openToastRegion,
  restoreToastFocus,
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
  useCallback,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from 'react'
import { useI18n } from './i18n.js'
import { useMergedRef } from './merge-refs.js'

export type {
  ToastQueue,
  ToastQueueOptions,
  ToastQueueItem,
  ToastQueueItemOptions,
  ToastQueueSnapshot,
  ToastPromiseValue,
  ToastPromiseOptions,
}

export function createToastQueue<TContent = ReactNode>(
  options?: ToastQueueOptions,
): ToastQueue<TContent> {
  return createCoreToastQueue<TContent>(options)
}

const defaultToastQueue = createToastQueue<ReactNode>()
const ToastQueueContext = createContext<ToastQueue<ReactNode> | null>(null)

export function useToast(queue?: ToastQueue<ReactNode>): ToastQueue<ReactNode> {
  const contextQueue = useContext(ToastQueueContext)
  return queue ?? contextQueue ?? defaultToastQueue
}

export interface ToastRegionProps {
  placement?: ToastPlacement
  label?: string
  dir?: string
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function ToastRegion({
  placement,
  label,
  dir,
  className,
  children,
  ref,
}: ToastRegionProps) {
  const regionRef = useRef<HTMLDivElement>(null)
  const setRef = useMergedRef(regionRef, ref)
  useEffect(() => regionRef.current ? openToastRegion(regionRef.current) : undefined, [])

  const i18n = useI18n()
  return (
    <div
      ref={setRef}
      popover="manual"
      dir={dir ?? (i18n.hasProvider ? i18n.direction : undefined)}
      className={cls('toast-region', className)}
      data-placement={placement}
      role="region"
      aria-label={label ?? i18n.t('toast.notifications', 'Notifications')}
      aria-live="polite"
    >
      {children}
    </div>
  )
}

export interface ToastProps {
  title?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  color?: SemanticColor
  variant?: ToastVariant
  closeable?: boolean
  exiting?: boolean
  /** Milliseconds; 0 or omitted keeps the toast until explicitly dismissed. */
  duration?: number
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
  onClose?: () => void
}

interface InternalToastProps extends ToastProps {
  toastId?: string
  timerRevision?: number
}

function ToastView({
  title,
  icon,
  action,
  color,
  variant,
  closeable,
  exiting,
  duration,
  className,
  children,
  ref,
  onClose,
  toastId,
  timerRevision = 0,
}: InternalToastProps) {
  const i18n = useI18n()
  const activeDuration = duration !== undefined && Number.isFinite(duration) && duration > 0 ? duration : 0
  const toastRef = useRef<HTMLDivElement>(null)
  const setRef = useMergedRef(toastRef, ref)
  const timerRef = useRef<ToastTimer | null>(null)
  const onCloseRef = useRef(onClose)
  const closedRef = useRef(false)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  const triggerClose = useCallback(() => {
    if (closedRef.current) return
    closedRef.current = true
    timerRef.current?.stop()
    onCloseRef.current?.()
  }, [])

  useEffect(() => {
    const node = toastRef.current
    if (!node) return
    const timer = new ToastTimer(() => triggerClose())
    timerRef.current = timer
    const unbind = bindToastTimer(node, timer)
    return () => {
      unbind()
      timer.stop()
      timerRef.current = null
    }
  }, [triggerClose])

  useEffect(() => {
    if (closedRef.current) return
    timerRef.current?.start(activeDuration)
  }, [activeDuration, timerRevision])

  return (
    <div
      ref={setRef}
      className={cls('toast', className)}
      role="alert"
      data-variant={variant}
      data-color={color}
      data-exiting={exiting ? 'true' : undefined}
      data-toast-id={toastId}
    >
      {icon && <span className="toast-icon" aria-hidden="true">{icon}</span>}
      <div className="toast-body">
        {title && <div className="toast-title">{title}</div>}
        {children && <div className="toast-description">{children}</div>}
      </div>
      {action && <div className="toast-action">{action}</div>}
      {closeable && (
        <button
          type="button"
          className="toast-close"
          aria-label={i18n.t('toast.dismiss', 'Dismiss')}
          onClick={triggerClose}
        >
          <svg
            aria-hidden="true"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="18" x2="6" y1="6" y2="18" />
            <line x1="6" x2="18" y1="6" y2="18" />
          </svg>
        </button>
      )}
      {activeDuration > 0 && (
        <div
          key={`${activeDuration}-${timerRevision}`}
          className="toast-progress"
          aria-hidden="true"
          style={{ '--toast-duration': `${activeDuration}ms` } as CSSProperties}
        />
      )}
    </div>
  )
}

export function Toast(props: ToastProps) {
  return <ToastView {...props} />
}

export interface ToasterProps {
  queue?: ToastQueue<ReactNode>
  placement?: ToastPlacement
  label?: string
  dir?: string
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function Toaster({
  queue,
  placement,
  label,
  dir,
  className,
  children,
  ref,
}: ToasterProps) {
  const activeQueue = queue ?? defaultToastQueue
  const snapshot = useSyncExternalStore(
    activeQueue.subscribe,
    activeQueue.getSnapshot,
    activeQueue.getServerSnapshot,
  )

  const regionRef = useRef<HTMLDivElement>(null)
  const setRegionRef = useMergedRef(regionRef, ref)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const focusedToastRef = useRef<{ id: string; index: number } | null>(null)
  const pendingFocusRef = useRef<{ index: number } | null>(null)
  const visibleRef = useRef(snapshot.visible)

  useEffect(() => {
    visibleRef.current = snapshot.visible
  }, [snapshot.visible])

  useEffect(() => {
    const region = regionRef.current
    if (!region) return

    const onFocusIn = (event: FocusEvent) => {
      if (event.relatedTarget instanceof HTMLElement && !region.contains(event.relatedTarget)) {
        previousFocusRef.current = event.relatedTarget
      }
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-toast-id]') : null
      const id = target?.dataset.toastId
      if (id) {
        const index = visibleRef.current.findIndex((item) => item.id === id)
        focusedToastRef.current = { id, index: Math.max(0, index) }
      }
    }

    const onFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && !region.contains(event.relatedTarget)) {
        focusedToastRef.current = null
      }
    }

    region.addEventListener('focusin', onFocusIn)
    region.addEventListener('focusout', onFocusOut)
    return () => {
      region.removeEventListener('focusin', onFocusIn)
      region.removeEventListener('focusout', onFocusOut)
    }
  }, [])

  useEffect(() => {
    const focused = focusedToastRef.current
    const focusedRemoved = focused !== null && !snapshot.visible.some((item) => item.id === focused.id)
    const pending = pendingFocusRef.current
    if (!pending && !focusedRemoved) return

    const targetIndex = pending ? pending.index : focused!.index
    pendingFocusRef.current = null
    focusedToastRef.current = null

    restoreToastFocus(regionRef.current, targetIndex, previousFocusRef.current)
  }, [snapshot.visible])

  const dismissToast = useCallback((id: string, index: number) => {
    const region = regionRef.current
    if (region) {
      const toastEl = Array.from(region.querySelectorAll<HTMLElement>('[data-toast-id]'))
        .find((node) => node.dataset.toastId === id)
      if (toastEl?.contains(document.activeElement)) {
        pendingFocusRef.current = { index }
      }
    }
    activeQueue.dismiss(id)
  }, [activeQueue])

  const region = (
    <ToastRegion ref={setRegionRef} placement={placement} label={label} dir={dir} className={className}>
      {snapshot.visible.map((item, index) => (
        <ToastView
          key={item.id}
          toastId={item.id}
          timerRevision={item.timerRevision}
          title={item.title}
          icon={item.icon}
          action={item.action}
          color={item.color}
          variant={item.variant}
          closeable={item.closeable}
          duration={item.duration}
          onClose={() => dismissToast(item.id, index)}
        >
          {item.description}
        </ToastView>
      ))}
    </ToastRegion>
  )

  if (children !== undefined) {
    return (
      <ToastQueueContext.Provider value={activeQueue}>
        {children}
        {region}
      </ToastQueueContext.Provider>
    )
  }

  return region
}
