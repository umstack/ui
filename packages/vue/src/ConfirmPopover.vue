<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ConfirmPopoverController } from '@umstack/core'
import type { ConfirmPopoverOptions } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/confirm-popover'

const props = withDefaults(defineProps<ConfirmPopoverOptions>(), {
  open: undefined,
  defaultOpen: undefined,
  showArrow: undefined,
  loading: undefined,
  disabled: undefined,
  disableAnimation: undefined,
})
const emit = defineEmits<{ 'update:open': [open: boolean] }>()
const root = ref<HTMLDivElement>()
let controller: ConfirmPopoverController | undefined

onMounted(() => {
  controller = new ConfirmPopoverController(root.value!, () => ({
    ...props,
    onOpenChange: open => {
      emit('update:open', open)
      props.onOpenChange?.(open)
    },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="confirm-popover-root">
    <span class="confirm-popover-trigger"><slot /></span>
  </div>
</template>
