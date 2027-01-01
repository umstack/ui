<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CookieConsentController } from '@umstack/core'
import type { CookieConsentOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/cookie-consent'

const props = withDefaults(defineProps<CookieConsentOptions>(), {
  open: undefined,
  defaultOpen: undefined,
  modal: undefined,
  queue: undefined,
  disableAnimation: undefined,
})
const emit = defineEmits<{ 'update:open': [open: boolean] }>()
const i18n = useI18n()
const options = () => ({ ...props, i18n: props.i18n ?? i18n.value })
const root = ref<HTMLDivElement>()
let controller: CookieConsentController | undefined

onMounted(() => {
  controller = new CookieConsentController(root.value!, () => ({
    ...options(),
    onOpenChange: open => {
      emit('update:open', open)
      props.onOpenChange?.(open)
    },
  }))
  controller.connect()
})
watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" data-cookie-consent-root />
</template>
