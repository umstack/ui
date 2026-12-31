import { DialogController, xIcon } from '@umstack/core'
import type { DialogCloseDetails, DialogOptions, OverlayPriority, OverlayQueue } from '@umstack/core'
import { createEffect, createUniqueId, onSettled, untrack } from 'solid-js'
import type { ParentProps } from 'solid-js'
import { useI18n } from './i18n.js'

export interface DialogProps extends ParentProps {
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  open?: boolean
  initialFocus?: DialogOptions['initialFocus']
  restoreFocus?: boolean
  queue?: boolean | OverlayQueue
  queuePriority?: OverlayPriority
  class?: string
  ref?: (el: HTMLDialogElement) => void
  onOpenChange?: (open: boolean, details: DialogCloseDetails) => void
}

export const dialogPropKeys = [
  'id', 'aria-label', 'aria-labelledby', 'aria-describedby', 'open', 'initialFocus',
  'restoreFocus', 'queue', 'queuePriority', 'class', 'ref', 'onOpenChange', 'children',
] as const

export function bindDialog(
  props: DialogProps,
  kind: 'modal' | 'drawer' | 'alert-dialog',
  getDismissal: () => Pick<DialogOptions, 'dismissable' | 'keyboardDismissDisabled' | 'modal' | 'movable'>,
  onCloseRequest?: () => void,
) {
  const id = `um-solid-dialog-${createUniqueId()}`
  let element: HTMLDialogElement
  let controller: DialogController | undefined
  const options = (): DialogOptions => ({
    ...getDismissal(),
    open: props.open ?? false,
    queue: props.queue,
    queuePriority: props.queuePriority,
    label: props['aria-label'],
    labelledBy: props['aria-labelledby'],
    describedBy: props['aria-describedby'],
    headingSelector: kind === 'alert-dialog' ? '.alert-dialog-heading' : `.${kind}-header`,
    bodySelector: `.${kind}-body`,
    initialFocus: props.initialFocus,
    restoreFocus: props.restoreFocus,
    onRequestOpen() {
      props.onOpenChange?.(true, { reason: 'action', returnValue: '' })
    },
    onRequestClose(reason, returnValue) {
      props.onOpenChange?.(false, { reason, returnValue })
      onCloseRequest?.()
      if (reason === 'native') queueMicrotask(() => { controller?.update(options()) })
    },
  })

  onSettled(() => {
    const events = new AbortController()
    controller = new DialogController(element, id)
    controller.connect(events.signal)
    controller.update(untrack(options))
    return () => {
      controller = undefined
      events.abort()
    }
  })
  createEffect(options, next => { controller?.update(next) })

  return (node: HTMLDialogElement) => {
    element = node
    untrack(() => props.ref?.(node))
  }
}

export function DialogCloseButton(props: { class: string; hidden?: boolean }) {
  const i18n = useI18n()
  return (
    <button class={props.class} type="button" aria-label={i18n().t('dialog.close', 'Close')} data-dialog-close="" hidden={props.hidden}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d={xIcon} />
      </svg>
    </button>
  )
}
