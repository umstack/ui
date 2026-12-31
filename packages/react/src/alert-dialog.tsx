import '@umstack/core/css/alert-dialog'
import type { AlertDialogSize, DialogCloseDetails, ModalPlacement, ModalBackdrop, SemanticColor } from '@umstack/core'
import type { Ref, ReactNode } from 'react'
import { cls } from './cls.js'
import { useDialog, type DialogProps } from './dialog.js'
import { useI18n } from './i18n.js'

export interface AlertDialogProps extends DialogProps {
  size?: AlertDialogSize
  placement?: ModalPlacement
  backdrop?: ModalBackdrop
  noDismiss?: boolean
  noKeyboardDismiss?: boolean
  ref?: Ref<HTMLDialogElement>
  onClose?: (details: DialogCloseDetails) => void
}

export function AlertDialog({
  size,
  placement,
  backdrop = 'opaque',
  noDismiss,
  noKeyboardDismiss,
  ref,
  onClose,
  ...props
}: AlertDialogProps) {
  const i18n = useI18n()
  const setRef = useDialog('alert-dialog', props, {
    dismissable: props.dismissable ?? !noDismiss,
    keyboardDismissDisabled: props.keyboardDismissDisabled ?? noKeyboardDismiss ?? false,
  }, ref, onClose)

  return (
    <dialog
      id={props.id}
      dir={props.dir ?? (i18n.hasProvider ? i18n.direction : undefined)}
      aria-label={props['aria-label']}
      aria-labelledby={props['aria-labelledby']}
      aria-describedby={props['aria-describedby']}
      aria-modal="true"
      ref={setRef}
      className={cls('alert-dialog', props.className)}
      role="alertdialog"
      data-size={size}
      data-placement={placement}
      data-backdrop={backdrop}
      data-disable-animation={props.disableAnimation ? '' : undefined}
    >
      {props.children}
    </dialog>
  )
}

export interface AlertDialogHeaderProps {
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function AlertDialogHeader({ className, children, ref }: AlertDialogHeaderProps) {
  return (
    <header ref={ref} className={cls('alert-dialog-header', className)}>
      {children}
    </header>
  )
}

export interface AlertDialogHeadingProps {
  id?: string
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLHeadingElement>
}

export function AlertDialogHeading({ id, className, children, ref }: AlertDialogHeadingProps) {
  return (
    <h2 id={id} ref={ref} className={cls('alert-dialog-heading', className)}>
      {children}
    </h2>
  )
}

export interface AlertDialogBodyProps {
  id?: string
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function AlertDialogBody({ id, className, children, ref }: AlertDialogBodyProps) {
  return (
    <div id={id} ref={ref} className={cls('alert-dialog-body', className)}>
      {children}
    </div>
  )
}

export interface AlertDialogFooterProps {
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLElement>
}

export function AlertDialogFooter({ className, children, ref }: AlertDialogFooterProps) {
  return (
    <footer ref={ref} className={cls('alert-dialog-footer', className)}>
      {children}
    </footer>
  )
}

export interface AlertDialogIconProps {
  status?: SemanticColor
  className?: string
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

export function AlertDialogIcon({ status = 'default', className, children, ref }: AlertDialogIconProps) {
  return (
    <div ref={ref} className={cls('alert-dialog-icon', className)} data-status={status} aria-hidden="true">
      {children}
    </div>
  )
}
