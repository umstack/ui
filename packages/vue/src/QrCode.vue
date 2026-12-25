<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { QrCodeController } from '@umstack/core'
import type { QrCodeProps } from './qr-code-types.js'
import '@umstack/core/css/qr-code'

const props = withDefaults(defineProps<QrCodeProps>(), {
  showDownload: undefined,
})
const emit = defineEmits<{ download: [svg: string] }>()
const root = ref<HTMLElement>()
let controller: QrCodeController | undefined

onMounted(() => {
  controller = new QrCodeController(root.value!, () => ({
    ...props,
    onDownload(svg) { emit('download', svg) },
  }))
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <figure ref="root" class="qr-code"></figure>
</template>
