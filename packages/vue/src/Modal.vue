<script setup lang="ts">
import '@umstack/core/css/modal'
import { xIcon } from '@umstack/core'
import type {
  ModalSize,
  ModalRadius,
  ModalPlacement,
  Shadow,
  ModalBackdrop,
  ModalScrollBehavior,
} from '@umstack/core/types'
import { useDialogBinding } from './dialog-binding'
import type { VueDialogProps } from './dialog-binding'
import { useI18n } from './i18n.js'

const i18n = useI18n()

const open = defineModel<boolean>('open')
const emit = defineEmits<{ close: [event: Event] }>()

const props = withDefaults(defineProps<VueDialogProps & {
  size?: ModalSize
  radius?: ModalRadius
  placement?: ModalPlacement
  shadow?: Shadow
  backdrop?: ModalBackdrop
  scrollBehavior?: ModalScrollBehavior
  noDismiss?: boolean
  noKeyboardDismiss?: boolean
  hideCloseButton?: boolean
  disableAnimation?: boolean
}>(), {
  placement: 'auto',
  backdrop: 'opaque',
  restoreFocus: true,
})

useDialogBinding('modal', open, props, () => ({
  dismissable: !props.noDismiss,
  keyboardDismissDisabled: props.noDismiss || props.noKeyboardDismiss,
}), event => emit('close', event))
</script>

<template>
  <dialog
    ref="dialogRef"
    class="modal"
    :dir="i18n.hasProvider ? i18n.direction : undefined"
    aria-modal="true"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
    :aria-describedby="ariaDescribedby"
    :data-size="size"
    :data-radius="radius"
    :data-placement="placement"
    :data-shadow="shadow"
    :data-backdrop="backdrop"
    :data-scroll-behavior="scrollBehavior"
    :data-disable-animation="disableAnimation || undefined"
    :data-has-close-button="!hideCloseButton ? 'true' : undefined"
  >
    <button
      v-if="!hideCloseButton"
      type="button"
      class="modal-close-btn"
      :aria-label="i18n.t('dialog.close', 'Close')"
      data-dialog-close
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path :d="xIcon" /></svg>
    </button>
    <slot />
  </dialog>
</template>
