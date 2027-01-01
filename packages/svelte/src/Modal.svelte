<script lang="ts">
  import '@umstack/core/css/modal'
  import { moveIcon, xIcon } from '@umstack/core'
  import type {
    ModalSize,
    ModalRadius,
    ModalPlacement,
    Shadow,
    ModalBackdrop,
    ModalScrollBehavior,
  } from '@umstack/core/types'
  import { attachDialog, type DialogProps } from './dialog.svelte.js'
  import { useI18n } from './i18n.svelte.js'

  interface Props extends DialogProps {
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
    size,
    radius,
    placement = 'auto',
    shadow,
    backdrop = 'opaque',
    scrollBehavior,
    noDismiss = false,
    noKeyboardDismiss = false,
    hideCloseButton = false,
    fullScreenOnMobile = false,
    movable = false,
    moveLabel,
    nonModal = false,
    disableAnimation = false,
    children,
    onOpenChange,
  }: Props = $props()

  const i18n = useI18n()
  const moveText = $derived(moveLabel ?? i18n.t('modal.moveWindow', 'Move window'))
  const bindDialog = attachDialog(bindingId, 'modal', () => ({
    open,
    initialFocus,
    restoreFocus,
    queue,
    queuePriority,
    modal: !nonModal,
    movable,
    label: ariaLabel,
    labelledBy: ariaLabelledby,
    describedBy: ariaDescribedby,
    dismissable: !noDismiss,
    keyboardDismissDisabled: noDismiss || noKeyboardDismiss,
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
  class="modal"
  data-size={size}
  data-radius={radius}
  data-placement={placement}
  data-shadow={shadow}
  data-backdrop={backdrop}
  data-scroll-behavior={scrollBehavior}
  data-fullscreen-mobile={fullScreenOnMobile ? '' : undefined}
  data-movable={movable ? '' : undefined}
  data-non-modal={nonModal ? '' : undefined}
  data-disable-animation={disableAnimation || undefined}
  data-has-close-button={!hideCloseButton ? 'true' : undefined}
>
  {#if !hideCloseButton}
    <button
      type="button"
      class="modal-close-btn"
      aria-label={i18n.t('dialog.close', 'Close')}
      data-dialog-close
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={xIcon} /></svg>
    </button>
  {/if}
  {#if movable}
    <button type="button" class="modal-move-btn" aria-label={moveText} title={moveText} data-dialog-move>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={moveIcon} /></svg>
    </button>
  {/if}
  {#if children}{@render children()}{/if}
</dialog>
