import { cls, controlledDismiss } from '@umstack/core'
import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type AriaAttributes,
  type KeyboardEvent,
  type KeyboardEventHandler,
  type MouseEvent,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react'
import { Button } from './button.js'
import { mergeRefs } from './merge-refs.js'

interface ShowPopoverOptions {
  source?: HTMLElement
}

type PopoverElement = HTMLElement & {
  showPopover: (options?: ShowPopoverOptions) => void
  hidePopover: () => void
}

export function showPopup(el: HTMLElement, source: HTMLElement | null): void {
  if (el.matches(':popover-open')) return
  const popup = el as PopoverElement
  try {
    if (source) popup.showPopover({ source })
    else popup.showPopover()
  } catch {
    try { popup.showPopover() } catch {}
  }
}

export function hidePopup(el: HTMLElement): void {
  if (!el.matches(':popover-open')) return
  try { (el as PopoverElement).hidePopover() } catch {}
}

export interface UseOverlayOptions {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  onOpen?: () => void
}

export interface OverlayState {
  controlled: boolean
  isOpen: boolean
  popupRef: RefObject<HTMLDivElement | null>
  triggerRef: RefObject<HTMLElement | null>
  requestOpen: () => void
  requestClose: () => void
  requestToggle: () => void
}

/**
 * Shared overlay lifecycle for React Dropdown and Popover:
 * controlled/uncontrolled state, one-time defaultOpen under StrictMode,
 * controlledDismiss for popover="manual", latest callbacks without resubscribing,
 * no redundant onOpenChange calls matching the current controlled value, and clean unmount.
 */
export function useOverlay({
  open,
  defaultOpen,
  onOpenChange,
  onOpen,
}: UseOverlayOptions): OverlayState {
  const controlled = open !== undefined
  const [internalOpen, setInternalOpen] = useState(() => Boolean(defaultOpen))
  const isOpen = controlled ? Boolean(open) : internalOpen

  const popupRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLElement>(null)
  const dismissRef = useRef<((active: boolean) => void) | null>(null)
  const lastReportedOpenRef = useRef(isOpen)
  const latestRef = useRef({ open, controlled, onOpenChange, onOpen })

  useEffect(() => {
    latestRef.current = { open, controlled, onOpenChange, onOpen }
    if (controlled) {
      lastReportedOpenRef.current = Boolean(open)
    }
  })

  useEffect(() => {
    const el = popupRef.current
    if (!el) return

    const handleToggle = (event: Event) => {
      const current = latestRef.current
      const domOpen = el.matches(':popover-open')
      const nextOpen = 'newState' in event
        ? (event as Event & { newState?: string }).newState === 'open'
        : domOpen
      if (nextOpen !== domOpen) return

      if (nextOpen) current.onOpen?.()

      if (current.controlled) {
        if (nextOpen !== Boolean(current.open)) {
          current.onOpenChange?.(nextOpen)
        }
        return
      }

      setInternalOpen(nextOpen)
      if (nextOpen !== lastReportedOpenRef.current) {
        lastReportedOpenRef.current = nextOpen
        current.onOpenChange?.(nextOpen)
      }
    }

    el.addEventListener('toggle', handleToggle)
    const dismiss = controlledDismiss(
      () => [popupRef.current, triggerRef.current],
      () => {
        const current = latestRef.current
        if (current.controlled && current.open) {
          current.onOpenChange?.(false)
        }
      },
    )
    dismissRef.current = dismiss

    return () => {
      dismiss(false)
      dismissRef.current = null
      el.removeEventListener('toggle', handleToggle)
      hidePopup(el)
    }
  }, [])

  useEffect(() => {
    const el = popupRef.current
    if (!el) return
    if (isOpen) showPopup(el, triggerRef.current)
    else hidePopup(el)
    dismissRef.current?.(Boolean(controlled && isOpen))
  }, [isOpen, controlled])

  const requestOpen = useCallback(() => {
    const current = latestRef.current
    if (current.controlled) {
      if (!current.open) current.onOpenChange?.(true)
      return
    }
    const el = popupRef.current
    if (el) showPopup(el, triggerRef.current)
  }, [])

  const requestClose = useCallback(() => {
    const current = latestRef.current
    if (current.controlled) {
      if (current.open) current.onOpenChange?.(false)
      return
    }
    const el = popupRef.current
    if (el) hidePopup(el)
  }, [])

  const requestToggle = useCallback(() => {
    const current = latestRef.current
    if (current.controlled) {
      current.onOpenChange?.(!current.open)
      return
    }
    const el = popupRef.current
    if (!el) return
    if (el.matches(':popover-open')) hidePopup(el)
    else showPopup(el, triggerRef.current)
  }, [])

  return {
    controlled,
    isOpen,
    popupRef,
    triggerRef,
    requestOpen,
    requestClose,
    requestToggle,
  }
}

interface AuthoredTriggerProps {
  id?: string
  type?: 'button' | 'submit' | 'reset'
  className?: string
  ref?: Ref<HTMLElement>
  onClick?: MouseEventHandler<HTMLElement>
  onKeyDown?: KeyboardEventHandler<HTMLElement>
}

export interface UseOverlayTriggerOptions {
  trigger: ReactNode
  triggerClassName: string
  popupId: string
  fallbackTriggerId?: string
  controlled: boolean
  isOpen: boolean
  hasPopup?: AriaAttributes['aria-haspopup']
  triggerRef: RefObject<HTMLElement | null>
  onControlledClick: () => void
  onKeyDown?: KeyboardEventHandler<HTMLElement>
}

export interface OverlayTriggerRenderResult {
  hasTrigger: boolean
  triggerId: string | undefined
  element: ReactNode
}

export function useOverlayTrigger({
  trigger,
  triggerClassName,
  popupId,
  fallbackTriggerId,
  controlled,
  isOpen,
  hasPopup,
  triggerRef,
  onControlledClick,
  onKeyDown,
}: UseOverlayTriggerOptions): OverlayTriggerRenderResult {
  const hasTrigger = trigger !== undefined && trigger !== null && trigger !== false && trigger !== true && trigger !== ''
  const isButtonElement = hasTrigger
    && isValidElement<AuthoredTriggerProps>(trigger)
    && (trigger.type === 'button' || trigger.type === Button)

  const authoredProps = isButtonElement ? trigger.props : undefined
  const authoredRef = authoredProps?.ref
  const mergedRef = useMemo(
    () => (authoredRef ? mergeRefs(triggerRef, authoredRef) : triggerRef),
    [triggerRef, authoredRef],
  )

  if (!hasTrigger) {
    return { hasTrigger: false, triggerId: undefined, element: null }
  }

  const resolvedTriggerId = typeof authoredProps?.id === 'string' && authoredProps.id
    ? authoredProps.id
    : fallbackTriggerId

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    authoredProps?.onClick?.(event)
    if (event.defaultPrevented || !controlled) return
    event.preventDefault()
    onControlledClick()
  }

  const handleKeyDown = onKeyDown || authoredProps?.onKeyDown
    ? (event: KeyboardEvent<HTMLElement>) => {
        authoredProps?.onKeyDown?.(event)
        if (!event.defaultPrevented) onKeyDown?.(event)
      }
    : undefined

  if (isButtonElement) {
    const clonedProps: Record<string, unknown> = {
      ref: mergedRef,
      className: cls(triggerClassName, authoredProps?.className),
      popoverTarget: !controlled ? popupId : undefined,
      'aria-controls': popupId,
      'aria-haspopup': hasPopup,
      'aria-expanded': isOpen,
      'data-open': isOpen ? 'true' : undefined,
      onClick: handleClick,
    }
    if (resolvedTriggerId !== undefined) clonedProps.id = resolvedTriggerId
    if (trigger.type === 'button' && authoredProps?.type === undefined) clonedProps.type = 'button'
    if (handleKeyDown) clonedProps.onKeyDown = handleKeyDown

    return {
      hasTrigger: true,
      triggerId: resolvedTriggerId,
      element: cloneElement(trigger as ReactElement<Record<string, unknown>>, clonedProps),
    }
  }

  return {
    hasTrigger: true,
    triggerId: resolvedTriggerId,
    element: (
      <button
        ref={triggerRef as RefObject<HTMLButtonElement | null>}
        id={resolvedTriggerId}
        type="button"
        className={cls(triggerClassName, 'btn')}
        data-variant="flat"
        data-color="default"
        popoverTarget={!controlled ? popupId : undefined}
        aria-controls={popupId}
        aria-haspopup={hasPopup}
        aria-expanded={isOpen}
        data-open={isOpen ? 'true' : undefined}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        {trigger}
      </button>
    ),
  }
}
