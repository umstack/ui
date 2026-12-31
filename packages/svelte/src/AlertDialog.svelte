<script lang="ts">
  import '@umstack/core/css/alert-dialog'
  import type { AlertDialogSize, ModalPlacement, ModalBackdrop } from '@umstack/core/types'
  import { attachDialog, type DialogProps } from './dialog.svelte.js'
  import { useI18n } from './i18n.svelte.js'

  interface Props extends DialogProps {
    size?: AlertDialogSize
    placement?: ModalPlacement
    backdrop?: ModalBackdrop
    noDismiss?: boolean
    noKeyboardDismiss?: boolean
    disableAnimation?: boolean
  }

  const bindingId = $props.id()
  let {
    dir,
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    open = $bindable(false),
    initialFocus,
    restoreFocus,
    queue,
    queuePriority,
    size = 'sm',
    placement = 'center',
    backdrop = 'opaque',
    noDismiss = false,
    noKeyboardDismiss = true,
    disableAnimation = false,
    children,
    onOpenChange,
  }: Props = $props()

  const i18n = useI18n()
  const bindDialog = attachDialog(bindingId, 'alert-dialog', () => ({
    open,
    initialFocus,
    restoreFocus,
    queue,
    queuePriority,
    label: ariaLabel,
    labelledBy: ariaLabelledby,
    describedBy: ariaDescribedby,
    dismissable: !noDismiss,
    keyboardDismissDisabled: noKeyboardDismiss,
    onRequestOpen: () => {
      open = true
      onOpenChange?.(true, { reason: 'action', returnValue: '' })
    },
    onRequestClose: (reason, returnValue) => {
      open = false
      onOpenChange?.(false, { reason, returnValue })
    },
  }))
</script>

<dialog
  {@attach bindDialog}
  dir={dir ?? (i18n.hasProvider ? i18n.direction : undefined)}
  {id}
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledby}
  aria-describedby={ariaDescribedby}
  class="alert-dialog"
  role="alertdialog"
  data-size={size}
  data-placement={placement}
  data-backdrop={backdrop}
  data-disable-animation={disableAnimation || undefined}
>
  {#if children}{@render children()}{/if}
</dialog>
