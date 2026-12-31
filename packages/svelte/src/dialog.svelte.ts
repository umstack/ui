import { DialogController, type DialogCloseDetails, type DialogOptions, type OverlayPriority, type OverlayQueue } from '@umstack/core'
import { getAbortSignal, untrack, type Snippet } from 'svelte'
import type { Attachment } from 'svelte/attachments'

export interface DialogProps {
  dir?: 'ltr' | 'rtl' | 'auto'
  /** Id of the `<dialog>`, for buttons with `commandfor`. */
  id?: string
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
  open?: boolean
  initialFocus?: DialogOptions['initialFocus']
  restoreFocus?: boolean
  queue?: boolean | OverlayQueue
  queuePriority?: OverlayPriority
  children?: Snippet
  onOpenChange?: (open: boolean, details: DialogCloseDetails) => void
}

export function attachDialog(
  id: string,
  kind: 'modal' | 'drawer' | 'alert-dialog',
  readOptions: () => DialogOptions,
): Attachment<HTMLDialogElement> {
  return dialog => {
    const controller = new DialogController(dialog, id)
    controller.connect(getAbortSignal())

    // Only options rerun. The attachment keeps the original dialog and controller.
    $effect(() => {
      const options = readOptions()
      untrack(() => controller.update({
        headingSelector: kind === 'alert-dialog' ? '.alert-dialog-heading' : `.${kind}-header`,
        bodySelector: `.${kind}-body`,
        ...options,
      }))
    })
  }
}
