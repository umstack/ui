import { DialogController, type DialogCloseDetails, type DialogOptions, type OverlayPriority, type OverlayQueue } from '@umstack/core'
import { useId, useLayoutEffect, useReducer, useRef, useState, type ReactNode, type Ref } from 'react'
import { useMergedRef } from './merge-refs.js'

export interface DialogProps {
  id?: string
  dir?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  open?: boolean
  defaultOpen?: boolean
  initialFocus?: DialogOptions['initialFocus']
  restoreFocus?: boolean
  dismissable?: boolean
  keyboardDismissDisabled?: boolean
  /** When true or given an OverlayQueue, waits until no other queued dialog is open before opening. */
  queue?: boolean | OverlayQueue
  queuePriority?: OverlayPriority
  disableAnimation?: boolean
  className?: string
  children?: ReactNode
  onBeforeClose?: (details: DialogCloseDetails) => boolean | void
  onOpenChange?: (open: boolean, details: DialogCloseDetails) => void
}

type DialogKind = 'modal' | 'drawer' | 'alert-dialog'
type DismissalOptions = Pick<DialogOptions, 'dismissable' | 'keyboardDismissDisabled' | 'modal' | 'movable'>

export function useDialog(
  kind: DialogKind,
  props: DialogProps,
  dismissal: DismissalOptions,
  ref: Ref<HTMLElement> | undefined,
  onClose: ((details: DialogCloseDetails) => void) | undefined,
) {
  'use no memo'
  const id = useId()
  const elementRef = useRef<HTMLDialogElement>(null)
  const controller = useRef<DialogController | null>(null)
  const [internalOpen, setInternalOpen] = useState(props.defaultOpen ?? false)
  const [, reconcileNativeClose] = useReducer((revision: number) => revision + 1, 0)
  const setRef = useMergedRef(elementRef, ref)
  const open = props.open ?? internalOpen

  useLayoutEffect(() => {
    const element = elementRef.current
    if (!element) return
    const lifecycle = new AbortController()
    const binding = new DialogController(element, id)
    controller.current = binding
    binding.connect(lifecycle.signal)
    return () => {
      controller.current = null
      lifecycle.abort()
    }
  }, [id])

  useLayoutEffect(() => {
    controller.current?.update({
      ...dismissal,
      open,
      queue: props.queue,
      queuePriority: props.queuePriority,
      label: props['aria-label'],
      labelledBy: props['aria-labelledby'],
      describedBy: props['aria-describedby'],
      headingSelector: kind === 'alert-dialog' ? '.alert-dialog-heading' : `.${kind}-header`,
      bodySelector: `.${kind}-body`,
      initialFocus: props.initialFocus,
      restoreFocus: props.restoreFocus,
      onRequestOpen: () => {
        if (props.open === undefined) setInternalOpen(true)
        props.onOpenChange?.(true, { reason: 'action', returnValue: '' })
      },
      onRequestClose: (reason, returnValue) => {
        const details = { reason, returnValue }
        const accepted = props.onBeforeClose?.(details) !== false
        if (accepted) {
          if (props.open === undefined) setInternalOpen(false)
          props.onOpenChange?.(false, details)
        }
        // A rejected request clears its reason. A native close may also need to reopen.
        if (!accepted || reason === 'native') reconcileNativeClose()
      },
      onClose: (reason, returnValue) => onClose?.({ reason, returnValue }),
    })
  })

  return setRef
}
