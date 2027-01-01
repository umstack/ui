import '@umstack/core/css/modal'
import { cls, moveIcon, xIcon, type DialogCloseDetails } from '@umstack/core'
import type {
  ModalSize,
  ModalRadius,
  ModalPlacement,
  ModalBackdrop,
  ModalScrollBehavior,
  Shadow,
} from '@umstack/core'
import type { Ref, ReactNode } from 'react'
import { useDialog, type DialogProps } from './dialog.js'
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
  ref?: Ref<HTMLElement>
  onClose?: (details: DialogCloseDetails) => void
}

export function Modal({
  size = 'md',
  radius = 'lg',
  placement = 'auto',
  shadow = 'lg',
  backdrop = 'opaque',
  scrollBehavior = 'normal',
  noDismiss,
  noKeyboardDismiss,
  hideCloseButton,
  fullScreenOnMobile,
  movable,
  moveLabel,
  nonModal,
  ref,
  onClose,
  ...props
}: ModalProps) {
  const i18n = useI18n()
  const moveText = moveLabel ?? i18n.t('modal.moveWindow', 'Move window')
  const setRef = useDialog('modal', props, {
    dismissable: props.dismissable ?? !noDismiss,
    keyboardDismissDisabled: props.keyboardDismissDisabled ?? noKeyboardDismiss ?? false,
    modal: !nonModal,
    movable,
  }, ref, onClose)

  return (
    <dialog
      id={props.id}
      dir={props.dir ?? (i18n.hasProvider ? i18n.direction : undefined)}
      aria-label={props['aria-label']}
      aria-labelledby={props['aria-labelledby']}
      aria-describedby={props['aria-describedby']}
      aria-modal={nonModal ? 'false' : 'true'}
      ref={setRef}
      className={cls('modal', props.className)}
      data-size={size}
      data-radius={radius}
      data-placement={placement}
      data-shadow={shadow}
      data-backdrop={backdrop}
      data-scroll-behavior={scrollBehavior}
      data-has-close-button={!hideCloseButton ? 'true' : undefined}
      data-fullscreen-mobile={fullScreenOnMobile ? '' : undefined}
      data-movable={movable ? '' : undefined}
      data-non-modal={nonModal ? '' : undefined}
      data-disable-animation={props.disableAnimation ? '' : undefined}
    >
      <button type="button" className="modal-close-btn" aria-label={i18n.t('dialog.close', 'Close')} data-dialog-close="" hidden={hideCloseButton}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={xIcon} />
        </svg>
      </button>
      {movable && (
        <button type="button" className="modal-move-btn" aria-label={moveText} title={moveText} data-dialog-move="">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d={moveIcon} />
          </svg>
        </button>
      )}
      {props.children}
    </dialog>
  )
}

export interface ModalHeaderProps {
  id?: string
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function ModalHeader({ id, className, children, ref }: ModalHeaderProps) {
  return (
    <header id={id} ref={ref} className={cls('modal-header', className)}>
      {children}
    </header>
  )
}

export interface ModalBodyProps {
  id?: string
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function ModalBody({ id, className, children, ref }: ModalBodyProps) {
  return (
    <div id={id} ref={ref as Ref<HTMLDivElement> | undefined} className={cls('modal-body', className)}>
      {children}
    </div>
  )
}

export interface ModalFooterProps {
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function ModalFooter({ className, children, ref }: ModalFooterProps) {
  return (
    <footer ref={ref} className={cls('modal-footer', className)}>
      {children}
    </footer>
  )
}
