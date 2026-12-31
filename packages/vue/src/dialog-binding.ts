import {
  nextTick,
  onBeforeUnmount,
  useId,
  useTemplateRef,
  watchPostEffect,
} from 'vue'
import type { Ref } from 'vue'
import { DialogController } from '@umstack/core'
import type { DialogCloseReason, DialogOptions, OverlayPriority, OverlayQueue } from '@umstack/core'

export interface VueDialogProps {
  initialFocus?: string | (() => HTMLElement | null | undefined)
  restoreFocus?: boolean
  queue?: boolean | OverlayQueue
  queuePriority?: OverlayPriority
  ariaLabel?: string
  ariaLabelledby?: string
  ariaDescribedby?: string
}

export function useDialogBinding(
  kind: 'modal' | 'drawer' | 'alert-dialog',
  open: Ref<boolean | undefined>,
  props: VueDialogProps,
  getDismissal: () => Pick<DialogOptions, 'dismissable' | 'keyboardDismissDisabled' | 'modal' | 'movable'>,
  onClose: (event: Event) => void,
) {
  const element = useTemplateRef<HTMLDialogElement>('dialogRef')
  const id = useId()
  let controller: DialogController | undefined
  let events: AbortController | undefined
  let pendingNativeClose = false

  function sync() {
    const options = {
      ...getDismissal(),
      open: !!open.value,
      queue: props.queue,
      queuePriority: props.queuePriority,
      headingSelector: kind === 'alert-dialog' ? '.alert-dialog-heading' : `.${kind}-header`,
      bodySelector: `.${kind}-body`,
      label: props.ariaLabel,
      labelledBy: props.ariaLabelledby,
      describedBy: props.ariaDescribedby,
      initialFocus: props.initialFocus,
      restoreFocus: props.restoreFocus,
      onRequestOpen: () => { open.value = true },
      onRequestClose,
    }
    if (!pendingNativeClose) controller?.update(options)
  }

  function onRequestClose(reason: DialogCloseReason) {
    pendingNativeClose = reason === 'native'
    open.value = false
    if (!pendingNativeClose) {
      void nextTick(() => {
        if (open.value) sync()
      })
    }
  }

  function handleClose(event: Event) {
    try {
      onClose(event)
    } finally {
      // Chromium can flush Vue updates between the controller's native close
      // listener and this one. Reopening would reset the event's return value.
      if (pendingNativeClose) {
        pendingNativeClose = false
        void nextTick(sync)
      }
    }
  }

  watchPostEffect(() => {
    if (!element.value) return
    if (!controller) {
      events = new AbortController()
      controller = new DialogController(element.value, `um-vue-dialog-${id}`)
      controller.connect(events.signal)
      element.value.addEventListener('close', handleClose, { signal: events.signal })
    }
    sync()
  })

  onBeforeUnmount(() => {
    controller = undefined
    events?.abort()
  })
}
