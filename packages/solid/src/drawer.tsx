import '@umstack/core/css/drawer'
import { cls } from '@umstack/core'
import { omit } from 'solid-js'
import type { ParentProps } from 'solid-js'
import type { DrawerSize, DrawerPlacement } from '@umstack/core'
import { bindDialog, DialogCloseButton, dialogPropKeys } from './dialog.js'
import type { DialogProps } from './dialog.js'
import { useI18n } from './i18n.js'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface DrawerProps extends DialogProps {
  placement?: DrawerPlacement
  size?: DrawerSize
  noDismiss?: boolean
  hideCloseButton?: boolean
  nonModal?: boolean
  disableAnimation?: boolean
  onClose?: () => void
}

export interface DrawerHeaderProps extends ParentProps {
  id?: string
  class?: string
  ref?: (el: HTMLElement) => void
}

export interface DrawerBodyProps extends ParentProps {
  id?: string
  class?: string
  ref?: (el: HTMLElement) => void
}

export interface DrawerFooterProps extends ParentProps {
  id?: string
  class?: string
  ref?: (el: HTMLElement) => void
}

// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------

export function Drawer(props: DrawerProps) {
  const i18n = useI18n()
  const rest = omit(props,
    ...dialogPropKeys, 'placement', 'size', 'noDismiss', 'hideCloseButton', 'nonModal', 'disableAnimation', 'onClose'
  )
  const dialogRef = bindDialog(props, 'drawer', () => ({
    dismissable: !props.noDismiss,
    keyboardDismissDisabled: props.noDismiss,
    modal: !props.nonModal,
  }), () => props.onClose?.())

  return (
    <dialog
      id={props.id}
      ref={dialogRef}
      class={cls('drawer', props.class)}
      data-placement={props.placement}
      data-size={props.size}
      data-non-modal={props.nonModal ? '' : undefined}
      data-disable-animation={props.disableAnimation ? '' : undefined}
      dir={i18n().hasProvider ? i18n().direction : undefined}
      {...rest}
    >
      <DialogCloseButton class="drawer-close" hidden={props.hideCloseButton} />
      {props.children}
    </dialog>
  )
}

const DRAWER_HEADER_LOCAL_KEYS = ['children', 'class', 'ref'] as const

export function DrawerHeader(props: DrawerHeaderProps) {
  const rest = omit(props, ...DRAWER_HEADER_LOCAL_KEYS)

  return (
    <header ref={props.ref} class={cls('drawer-header', props.class)} {...rest}>
      {props.children}
    </header>
  )
}

const DRAWER_BODY_LOCAL_KEYS = ['children', 'class', 'ref'] as const

export function DrawerBody(props: DrawerBodyProps) {
  const rest = omit(props, ...DRAWER_BODY_LOCAL_KEYS)

  return (
    <div ref={props.ref} class={cls('drawer-body', props.class)} {...rest}>
      {props.children}
    </div>
  )
}

const DRAWER_FOOTER_LOCAL_KEYS = ['children', 'class', 'ref'] as const

export function DrawerFooter(props: DrawerFooterProps) {
  const rest = omit(props, ...DRAWER_FOOTER_LOCAL_KEYS)

  return (
    <footer ref={props.ref} class={cls('drawer-footer', props.class)} {...rest}>
      {props.children}
    </footer>
  )
}
