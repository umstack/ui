<script setup lang="ts">
import { computed } from 'vue'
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
import { useDialogBinding } from './dialog-binding'
import type { VueDialogProps } from './dialog-binding'
import { useI18n } from './i18n.js'

const i18n = useI18n()
const moveText = computed(() => props.moveLabel ?? i18n.value.t('modal.moveWindow', 'Move window'))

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
  /** Fill the screen on phones. */
  fullScreenOnMobile?: boolean
  /** Let people move the window by its header, or with the arrow keys and clicks of a button. No effect on phones. */
  movable?: boolean
  /** Name of the button that moves the window. */
  moveLabel?: string
  /** Leave the page behind the window usable: no backdrop, no scroll lock, and Tab can leave the window. */
  nonModal?: boolean
  disableAnimation?: boolean
}>(), {
  placement: 'auto',
  backdrop: 'opaque',
  restoreFocus: true,
})

useDialogBinding('modal', open, props, () => ({
  dismissable: !props.noDismiss,
  keyboardDismissDisabled: props.noDismiss || props.noKeyboardDismiss,
  modal: !props.nonModal,
  movable: props.movable,
}), event => emit('close', event))
</script>

<template>
  <dialog
    ref="dialogRef"
    class="modal"
    :dir="i18n.hasProvider ? i18n.direction : undefined"
    :aria-modal="nonModal ? 'false' : 'true'"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
    :aria-describedby="ariaDescribedby"
    :data-size="size"
    :data-radius="radius"
    :data-placement="placement"
    :data-shadow="shadow"
    :data-backdrop="backdrop"
    :data-scroll-behavior="scrollBehavior"
    :data-fullscreen-mobile="fullScreenOnMobile ? '' : undefined"
    :data-movable="movable ? '' : undefined"
    :data-non-modal="nonModal ? '' : undefined"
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
    <button v-if="movable" type="button" class="modal-move-btn" :aria-label="moveText" :title="moveText" data-dialog-move>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path :d="moveIcon" /></svg>
    </button>
    <slot />
  </dialog>
</template>
