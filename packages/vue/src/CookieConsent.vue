<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CookieConsentController } from '@umstack/core'
import type { CookieConsentOptions } from '@umstack/core'
import '@umstack/core/css/cookie-consent'

const props = withDefaults(defineProps<CookieConsentOptions>(), {
  open: undefined,
  defaultOpen: undefined,
  modal: undefined,
  queue: undefined,
  disableAnimation: undefined,
})
const emit = defineEmits<{ 'update:open': [open: boolean] }>()
const root = ref<HTMLDivElement>()
let controller: CookieConsentController | undefined

onMounted(() => {
  controller = new CookieConsentController(root.value!, () => ({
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
  <div ref="root" style="display: contents" />
</template>
