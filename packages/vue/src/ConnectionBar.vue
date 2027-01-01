<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ConnectionBarController } from '@umstack/core'
import type { ConnectionBarOptions } from '@umstack/core'
import { useI18n } from './i18n.js'
import '@umstack/core/css/connection-bar'

const props = withDefaults(defineProps<ConnectionBarOptions>(), {
  disableAnimation: undefined,
})
const i18n = useI18n()
const options = () => ({ ...props, i18n: props.i18n ?? i18n.value })
const root = ref<HTMLDivElement>()
let controller: ConnectionBarController | undefined

onMounted(() => {
  controller = new ConnectionBarController(root.value!, options)
  controller.connect()
})
watch(options, () => controller?.sync(), { flush: 'post' })
onBeforeUnmount(() => controller?.disconnect())
</script>

<template>
  <div ref="root" class="connection-bar" hidden />
</template>
