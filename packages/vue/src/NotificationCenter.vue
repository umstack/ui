<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { NotificationCenterController } from '@umstack/core'
import type { NotificationCenterOptions } from '@umstack/core'
import '@umstack/core/css/popover'
import '@umstack/core/css/notification-center'

const props = withDefaults(defineProps<NotificationCenterOptions>(), {
  open: undefined,
  defaultOpen: undefined,
  dismissible: undefined,
  disableAnimation: undefined,
})
const emit = defineEmits<{ 'update:open': [open: boolean] }>()
const root = ref<HTMLDivElement>()
let controller: NotificationCenterController | undefined

onMounted(() => {
  controller = new NotificationCenterController(root.value!, () => ({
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
  <div ref="root" class="notification-center" />
</template>
