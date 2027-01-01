import '@umstack/core/css/modal'
import { cls, moveIcon } from '@umstack/core'
import type { ModalBackdrop, ModalPlacement, ModalRadius, ModalScrollBehavior, ModalSize, Shadow } from '@umstack/core'
import { omit, Show } from 'solid-js'
import type { ParentProps } from 'solid-js'
import { bindDialog, DialogCloseButton, dialogPropKeys } from './dialog.js'
import type { DialogProps } from './dialog.js'
import { useI18n } from './i18n.js'

export interface ModalProps extends DialogProps {
  size?: ModalSize
  radius?: ModalRadius
  placement?: ModalPlacement
  shadow?: Shadow
  backdrop?: ModalBackdrop
  scrollBehavior?: ModalScrollBehavior
  noDismiss?: boolean
  noKeyboardDismiss?: boolean
  hideCloseButton?: boolean
  /** Fill the screen on phones. */
  fullScreenOnMobile?: boolean
  /** Let people move the window by its header, or with the arrow keys and clicks of a button. No effect on phones. */
  movable?: boolean
  /** Name of the button that moves the window. */
  moveLabel?: string
  /** Leave the page behind the window usable: no backdrop, no scroll lock, and Tab can leave the window. */
  nonModal?: boolean
  disableAnimation?: boolean
}

export interface ModalHeaderProps extends ParentProps {
  id?: string
  class?: string
  ref?: (el: HTMLElement) => void
}

export type ModalBodyProps = ModalHeaderProps
export type ModalFooterProps = ModalHeaderProps

export function Modal(props: ModalProps) {
  const i18n = useI18n()
  const moveText = () => props.moveLabel ?? i18n().t('modal.moveWindow', 'Move window')
  const rest = omit(props,
    ...dialogPropKeys, 'size', 'radius', 'placement', 'shadow', 'backdrop', 'scrollBehavior',
    'noDismiss', 'noKeyboardDismiss', 'hideCloseButton', 'fullScreenOnMobile', 'movable', 'moveLabel', 'nonModal', 'disableAnimation'
  )
  const dialogRef = bindDialog(props, 'modal', () => ({
    dismissable: !props.noDismiss,
    keyboardDismissDisabled: props.noKeyboardDismiss,
    modal: !props.nonModal,
    movable: props.movable,
  }))

  return (
    <dialog
      id={props.id}
      ref={dialogRef}
      class={cls('modal', props.class)}
      data-size={props.size ?? 'md'}
      data-radius={props.radius ?? 'lg'}
      data-placement={props.placement ?? 'auto'}
      data-shadow={props.shadow ?? 'lg'}
      data-backdrop={props.backdrop ?? 'opaque'}
      data-scroll-behavior={props.scrollBehavior ?? 'normal'}
      data-dismissable={props.noDismiss ? undefined : ''}
      data-has-close-button={props.hideCloseButton ? undefined : 'true'}
      data-fullscreen-mobile={props.fullScreenOnMobile ? '' : undefined}
      data-movable={props.movable ? '' : undefined}
      data-non-modal={props.nonModal ? '' : undefined}
      data-disable-animation={props.disableAnimation ? '' : undefined}
      dir={i18n().hasProvider ? i18n().direction : undefined}
      {...rest}
    >
      <DialogCloseButton class="modal-close-btn" hidden={props.hideCloseButton} />
      <Show when={props.movable}>
        <button type="button" class="modal-move-btn" aria-label={moveText()} title={moveText()} data-dialog-move="">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={moveIcon} /></svg>
        </button>
      </Show>
      {props.children}
    </dialog>
  )
}

const MODAL_SLOT_KEYS = ['id', 'ref', 'class', 'children'] as const

export function ModalHeader(props: ModalHeaderProps) {
  const rest = omit(props, ...MODAL_SLOT_KEYS)
  return <header id={props.id} ref={props.ref} class={cls('modal-header', props.class)} {...rest}>{props.children}</header>
}

export function ModalBody(props: ModalBodyProps) {
  const rest = omit(props, ...MODAL_SLOT_KEYS)
  return <div id={props.id} ref={props.ref} class={cls('modal-body', props.class)} {...rest}>{props.children}</div>
}

export function ModalFooter(props: ModalFooterProps) {
  const rest = omit(props, ...MODAL_SLOT_KEYS)
  return <footer id={props.id} ref={props.ref} class={cls('modal-footer', props.class)} {...rest}>{props.children}</footer>
}
