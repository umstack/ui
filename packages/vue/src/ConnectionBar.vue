<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ConnectionBarController } from '@umstack/core'
import type { ConnectionBarOptions } from '@umstack/core'
import '@umstack/core/css/connection-bar'

const props = withDefaults(defineProps<ConnectionBarOptions>(), {
  disableAnimation: undefined,
})
const root = ref<HTMLDivElement>()
let controller: ConnectionBarController | undefined

onMounted(() => {
  controller = new ConnectionBarController(root.value!, () => props)
  controller.connect()
})
watch(() => ({ ...props }), () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="connection-bar" hidden />
</template>
