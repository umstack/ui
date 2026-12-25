<script setup lang="ts">
import '@umstack/core/css/alert-dialog'
import type { AlertDialogSize, ModalPlacement, ModalBackdrop } from '@umstack/core/types'
import { useDialogBinding } from './dialog-binding'
import type { VueDialogProps } from './dialog-binding'
import { useI18n } from './i18n.js'

const i18n = useI18n()

const open = defineModel<boolean>('open')
const emit = defineEmits<{ close: [event: Event] }>()

const props = withDefaults(defineProps<VueDialogProps & {
  size?: AlertDialogSize
  placement?: ModalPlacement
  backdrop?: ModalBackdrop
  noDismiss?: boolean
  noKeyboardDismiss?: boolean
  disableAnimation?: boolean
}>(), {
  size: 'sm',
  placement: 'center',
  backdrop: 'opaque',
  restoreFocus: true,
})

useDialogBinding('alert-dialog', open, props, () => ({
  dismissable: !props.noDismiss,
  keyboardDismissDisabled: props.noKeyboardDismiss,
}), event => emit('close', event))
</script>

<template>
  <dialog
    ref="dialogRef"
    class="alert-dialog"
    :dir="i18n.hasProvider ? i18n.direction : undefined"
    role="alertdialog"
    aria-modal="true"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
    :aria-describedby="ariaDescribedby"
    :data-size="size"
    :data-placement="placement"
    :data-backdrop="backdrop"
    :data-disable-animation="disableAnimation || undefined"
  >
    <slot />
  </dialog>
</template>
