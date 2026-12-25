<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { SessionWarningController } from '@umstack/core'
import type { SessionWarningOptions } from '@umstack/core'
import '@umstack/core/css/alert-dialog'
import '@umstack/core/css/session-warning'

const props = withDefaults(defineProps<SessionWarningOptions>(), {
  extending: undefined,
  queue: undefined,
  disableAnimation: undefined,
})
const root = ref<HTMLDivElement>()
let controller: SessionWarningController | undefined

onMounted(() => {
  controller = new SessionWarningController(root.value!, () => props)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" style="display: contents" />
</template>
